import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Loan, Payment, LedgerEntry } from "@/models";
import { CreatePaymentSchema } from "@/lib/validation";
import { generateVoucherNo } from "@/lib/voucher";
import { calculateInterestTillDate } from "@/lib/interest";
import { allocatePayment } from "@/lib/paymentAllocator";
import { createPaymentEntries } from "@/lib/ledger";

/**
 * Helper function to retrieve the loan detail summary matching GET /api/loans/[id]
 */
async function getLoanDetails(
  loanId: mongoose.Types.ObjectId | string,
  session?: mongoose.ClientSession
) {
  const loan = await Loan.findById(loanId).session(session || null);
  if (!loan) return null;

  const payments = await Payment.find({ loanId: loan._id }).session(session || null);
  const principalPaid = payments.reduce((sum, p) => sum + p.principalPortion, 0);
  const interestPaid = payments.reduce((sum, p) => sum + p.interestPortion, 0);
  const balancePrincipal = Math.max(0, loan.principal - principalPaid);

  const today = new Date();
  const totalInterest = calculateInterestTillDate(
    loan.principal,
    loan.interestRatePerMonth,
    loan.loanDate,
    today
  );
  const interestTillDate = Math.max(0, totalInterest - interestPaid);
  const totalAmountPayable = balancePrincipal + interestTillDate;

  return {
    loan,
    payments,
    principalPaid: Math.round(principalPaid * 100) / 100,
    interestPaid: Math.round(interestPaid * 100) / 100,
    balancePrincipal: Math.round(balancePrincipal * 100) / 100,
    interestTillDate: Math.round(interestTillDate * 100) / 100,
    totalAmountPayable: Math.round(totalAmountPayable * 100) / 100,
  };
}

export async function POST(request: NextRequest) {
  await connectDB();

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const body = await request.json();

    // 1. Validate payment input with Zod schema
    const validationResult = CreatePaymentSchema.safeParse(body);
    if (!validationResult.success) {
      await session.abortTransaction();
      await session.endSession();
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validationResult.error.flatten(),
        },
        { status: 400 }
      );
    }

    const input = validationResult.data;

    // 2. Fetch the corresponding loan document
    const loan = await Loan.findById(input.loanId).session(session);
    if (!loan) {
      await session.abortTransaction();
      await session.endSession();
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    // 3. Reject payment if loan is already closed (fully settled)
    if (loan.status === "closed") {
      await session.abortTransaction();
      await session.endSession();
      return NextResponse.json(
        { error: "Cannot process payment. This loan is already closed." },
        { status: 409 }
      );
    }

    // 4. Fetch all existing payments for this loan to compute cumulative amounts paid so far
    const existingPayments = await Payment.find({ loanId: loan._id }).session(session);
    const principalPaidSoFar = existingPayments.reduce(
      (sum, p) => sum + p.principalPortion,
      0
    );
    const interestPaidSoFar = existingPayments.reduce(
      (sum, p) => sum + p.interestPortion,
      0
    );

    // Compute outstanding principal at the time of payment
    const principalDue = Math.max(0, loan.principal - principalPaidSoFar);

    // Compute interest accrued up to the payment date on the original principal
    const totalInterestAccrued = calculateInterestTillDate(
      loan.principal,
      loan.interestRatePerMonth,
      loan.loanDate,
      input.paymentDate
    );

    // Compute outstanding interest due at the time of payment (accrued minus paid so far)
    const interestDue = Math.max(0, totalInterestAccrued - interestPaidSoFar);

    // 5. Allocate payment between interest and principal
    // Inline explanation of the interest/principal split logic:
    // - According to accounting rules (pawn-broker standard), interest must be settled first.
    // - Therefore, allocatePayment applies the received amount to the outstanding interest due.
    // - Any remainder of the payment amount is then applied to reduce the outstanding principal.
    // - If the payment exceeds both outstanding interest and principal, it returns a positive overpayment.
    const allocation = allocatePayment(input.amountPaid, interestDue, principalDue);

    // 6. Reject if amountPaid would cause an overpayment beyond total amount payable
    if (allocation.overpayment > 0) {
      await session.abortTransaction();
      await session.endSession();
      return NextResponse.json(
        {
          error: `Payment amount of ${input.amountPaid} exceeds total outstanding dues of ${
            interestDue + principalDue
          } (Interest: ${interestDue}, Principal: ${principalDue}) at the time of payment.`,
        },
        { status: 409 }
      );
    }

    // 7. Generate next sequential voucher number
    const voucherNo = await generateVoucherNo();

    // 8. Create the Payment document
    const payment = new Payment({
      loanId: loan._id,
      paymentDate: input.paymentDate,
      amountPaid: input.amountPaid,
      interestPortion: allocation.interestPortion,
      principalPortion: allocation.principalPortion,
      voucherNo,
    });
    await payment.save({ session });

    // 9. Call createPaymentEntries() to generate double-entry ledger bookkeeping transactions
    // - Cash/Bank is debited for (interestPortion + principalPortion)
    // - LoansReceivable is credited for principalPortion (asset decrease)
    // - InterestIncome is credited for interestPortion (revenue increase)
    const ledgerEntriesData = createPaymentEntries(
      voucherNo,
      input.paymentDate,
      input.amountPaid,
      allocation.interestPortion,
      allocation.principalPortion,
      input.paymentMode
    );

    const ledgerEntries = ledgerEntriesData.map((entry) => ({
      ...entry,
      relatedLoanId: loan._id,
      relatedPaymentId: payment._id,
    }));

    await LedgerEntry.insertMany(ledgerEntries, { session });

    // 10. Check if the remaining principal becomes 0, and if so, close the loan
    const newBalancePrincipal = principalDue - allocation.principalPortion;
    if (newBalancePrincipal <= 0) {
      loan.status = "closed";
      await loan.save({ session });
    }

    // Commit transaction
    await session.commitTransaction();
    await session.endSession();

    // 11. Fetch and return the updated loan details (same shape as GET /api/loans/[id])
    const updatedDetails = await getLoanDetails(loan._id);
    return NextResponse.json(updatedDetails, { status: 201 });
  } catch (error: any) {
    await session.abortTransaction();
    await session.endSession();

    // Catch Mongoose Schema validation constraints
    if (error.name === "ValidationError") {
      const fieldErrors: Record<string, string[]> = {};
      for (const key in error.errors) {
        fieldErrors[key] = [error.errors[key].message];
      }
      return NextResponse.json(
        {
          error: "Database validation failed",
          details: { fieldErrors },
        },
        { status: 400 }
      );
    }

    // Catch Mongo DB duplicate key issues (e.g. unique voucher index duplicate)
    if (error.code === 11000) {
      const key = Object.keys(error.keyValue)[0];
      return NextResponse.json(
        {
          error: `A record with this ${key} already exists in our system. Please make sure to input a unique value.`,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        error:
          error.message ||
          "An unexpected system error occurred while processing the payment. Please try again later.",
      },
      { status: 500 }
    );
  }
}
