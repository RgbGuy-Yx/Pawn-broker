import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Customer, Loan, LedgerEntry } from "@/models";
import { CreateLoanSchema } from "@/lib/validation";
import { generateVoucherNo } from "@/lib/voucher";
import { createLoanEntries } from "@/lib/ledger";

export async function POST(request: NextRequest) {
  await connectDB();

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const body = await request.json();

    // 1. Validate input with the Zod loan schema
    const validationResult = CreateLoanSchema.safeParse(body);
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

    // 2. Find or create the Customer
    let customer = null;

    // If the customerId provided is a valid MongoDB ObjectId, search by ID
    if (mongoose.Types.ObjectId.isValid(input.customerId)) {
      customer = await Customer.findById(input.customerId).session(session);
    }

    // If not found by ID (or ID was invalid), check if we can resolve using flat or nested request body fields
    if (!customer) {
      const phone = (
        body.phone ||
        body.customerPhone ||
        (mongoose.Types.ObjectId.isValid(input.customerId) ? "" : input.customerId)
      )?.trim();
      const name = (body.name || body.customerName)?.trim();
      const address = (body.address || body.customerAddress || "")?.trim();

      if (phone) {
        // Search by phone to prevent duplicate customer records
        customer = await Customer.findOne({ phone }).session(session);
      }

      if (!customer) {
        // If still not found and we have enough details, create a new customer
        if (!name || !phone) {
          await session.abortTransaction();
          await session.endSession();
          return NextResponse.json(
            {
              error:
                "Customer not found. Please provide name and phone to create a new customer.",
            },
            { status: 400 }
          );
        }

        customer = new Customer({
          name,
          phone,
          address,
        });
        await customer.save({ session });
      }
    }

    // 3. Compute netWeight = grossWeight - stoneWeight (Zod schema ensures grossWeight >= stoneWeight)
    const netWeight = input.grossWeight - input.stoneWeight;

    // 4. Generate a voucher number (queries the highest existing voucherNo)
    const voucherNo = await generateVoucherNo();

    // 5. Create the Loan document
    const loan = new Loan({
      customerId: customer._id,
      loanDate: input.loanDate,
      principal: input.principal,
      interestRatePerMonth: input.interestRatePerMonth,
      itemName: input.itemName,
      grossWeight: input.grossWeight,
      stoneWeight: input.stoneWeight,
      netWeight,
      estimatedValue: input.estimatedValue,
      paymentMode: input.paymentMode,
      status: "active",
    });

    await loan.save({ session });

    // 6. Call createLoanEntries() and insert the resulting LedgerEntry documents
    const ledgerEntriesData = createLoanEntries(
      voucherNo,
      input.loanDate,
      input.principal,
      input.paymentMode
    );

    const ledgerEntries = ledgerEntriesData.map((entry) => ({
      ...entry,
      relatedLoanId: loan._id,
    }));

    const insertedEntries = await LedgerEntry.insertMany(ledgerEntries, {
      session,
    });

    // Commit transaction
    await session.commitTransaction();
    await session.endSession();

    // 7. Return the created loan with its ledger entries
    return NextResponse.json(
      {
        loan,
        ledgerEntries: insertedEntries,
      },
      { status: 201 }
    );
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

    // Catch Mongo DB duplicate key issues (e.g. phone already exists if unique index added)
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
          "An unexpected system error occurred while creating the loan. Please try again later.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  await connectDB();

  try {
    const loans = await Loan.find({})
      .populate("customerId")
      .sort({ createdAt: -1 });

    return NextResponse.json(loans);
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error.message || "An error occurred while fetching loans",
      },
      { status: 500 }
    );
  }
}
