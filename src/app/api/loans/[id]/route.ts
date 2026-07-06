import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Loan, Payment } from "@/models";
import { calculateInterestTillDate } from "@/lib/interest";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();

  try {
    const { id } = await params;

    // Fetch the loan
    const loan = await Loan.findById(id).populate("customerId");
    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    // Fetch all payments for this loan
    const payments = await Payment.find({ loanId: loan._id });

    // Sum principalPortion and interestPortion paid so far
    const principalPaid = payments.reduce((sum, p) => sum + p.principalPortion, 0);
    const interestPaid = payments.reduce((sum, p) => sum + p.interestPortion, 0);

    // Compute balance principal
    const balancePrincipal = Math.max(0, loan.principal - principalPaid);

    // Use calculateInterestTillDate() to compute interest accrued up to today
    const today = new Date();
    const interestAccrued = calculateInterestTillDate(
      loan.principal,
      loan.interestRatePerMonth,
      loan.loanDate,
      today
    );

    // Outstanding interest is interest accrued up to today minus interest already paid
    const outstandingInterest = Math.max(0, interestAccrued - interestPaid);

    // totalAmountPayable = balancePrincipal + outstanding interest
    const totalAmountPayable = balancePrincipal + outstandingInterest;

    return NextResponse.json({
      loan,
      payments,
      principalPaid: Math.round(principalPaid * 100) / 100,
      interestPaid: Math.round(interestPaid * 100) / 100,
      balancePrincipal: Math.round(balancePrincipal * 100) / 100,
      interestTillDate: Math.round(outstandingInterest * 100) / 100, // outstanding interest
      totalAmountPayable: Math.round(totalAmountPayable * 100) / 100,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error.message || "An error occurred while fetching loan details",
      },
      { status: 500 }
    );
  }
}
