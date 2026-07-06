import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { LedgerEntry } from "@/models";

export async function GET(request: NextRequest) {
  await connectDB();

  try {
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const filter: any = {};

    // Apply optional date filters if provided
    if (startDate) {
      const start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return NextResponse.json(
          { error: "Invalid startDate format. Use YYYY-MM-DD or ISO string." },
          { status: 400 }
        );
      }
      filter.date = { ...filter.date, $gte: start };
    }

    if (endDate) {
      const end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return NextResponse.json(
          { error: "Invalid endDate format. Use YYYY-MM-DD or ISO string." },
          { status: 400 }
        );
      }
      filter.date = { ...filter.date, $lte: end };
    }

    // Return all LedgerEntry documents sorted by date ascending, and grouped by voucherNo
    // Sorting by date first and then voucherNo ensures entries for the same voucher are adjacent
    const entries = await LedgerEntry.find(filter)
      .sort({ date: 1, voucherNo: 1 })
      .lean();

    // Map each LedgerEntry document to the requested output shape
    const formattedEntries = entries.map((entry) => ({
      date: entry.date,
      voucherNo: entry.voucherNo,
      account: entry.account,
      debit: entry.debit,
      credit: entry.credit,
    }));

    // Sum total debit and total credit amounts
    let totalDebit = 0;
    let totalCredit = 0;
    for (const entry of formattedEntries) {
      totalDebit += entry.debit;
      totalCredit += entry.credit;
    }

    // Round calculations to 2 decimal places to avoid floating point issues
    totalDebit = Math.round(totalDebit * 100) / 100;
    totalCredit = Math.round(totalCredit * 100) / 100;

    // Assert that totalDebit and totalCredit are equal
    const balanced = totalDebit === totalCredit;

    return NextResponse.json({
      entries: formattedEntries,
      totals: {
        totalDebit,
        totalCredit,
      },
      balanced,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error.message || "An error occurred while fetching the daybook",
      },
      { status: 500 }
    );
  }
}
