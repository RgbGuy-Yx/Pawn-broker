// ---------------------------------------------------------------------------
// voucher.ts — Sequential voucher-number generator.
//
// Produces IDs of the form  V-0001, V-0002, …  by querying the highest
// existing voucherNo in the LedgerEntry collection and incrementing it.
//
// Unlike the other /lib files this one DOES hit the database — it's the
// only exception, kept here for cohesion since voucher numbers are tightly
// coupled to ledger entries.
// ---------------------------------------------------------------------------

import LedgerEntry from "../models/LedgerEntry";

/** Prefix used for all generated voucher numbers. */
const VOUCHER_PREFIX = "V-";

/** Number of digits in the numeric portion (zero-padded). */
const PAD_LENGTH = 4;

/**
 * Generate the next sequential voucher number.
 *
 * Queries the LedgerEntry collection for the document with the highest
 * voucherNo, extracts the numeric suffix, increments it, and returns
 * the new voucher string.
 *
 * @returns A string like "V-0001", "V-0002", etc.
 *
 * @example
 *   // If the highest existing voucherNo in LedgerEntry is "V-0042":
 *   await generateVoucherNo(); // → "V-0043"
 *
 *   // If no ledger entries exist yet:
 *   await generateVoucherNo(); // → "V-0001"
 */
export async function generateVoucherNo(): Promise<string> {
  // Find the single document with the lexicographically highest voucherNo.
  // Because our voucher numbers are zero-padded to a fixed width,
  // lexicographic order matches numeric order.
  const latest = await LedgerEntry.findOne({})
    .sort({ voucherNo: -1 })
    .select("voucherNo")
    .lean();

  let nextNum = 1;

  if (latest?.voucherNo) {
    // Extract the numeric portion after the prefix.
    const numericPart = latest.voucherNo.replace(VOUCHER_PREFIX, "");
    const parsed = parseInt(numericPart, 10);

    if (!Number.isNaN(parsed)) {
      nextNum = parsed + 1;
    }
  }

  // Zero-pad and assemble.
  return `${VOUCHER_PREFIX}${String(nextNum).padStart(PAD_LENGTH, "0")}`;
}
