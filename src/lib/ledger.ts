// ---------------------------------------------------------------------------
// ledger.ts — Double-entry bookkeeping helpers for the pawn-broker module.
//
// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║  ACCOUNTING RULES (plain English)                                       ║
// ╠═══════════════════════════════════════════════════════════════════════════╣
// ║                                                                         ║
// ║  1. Every financial transaction is recorded as at least TWO ledger      ║
// ║     entries — one debit and one credit — that always balance:           ║
// ║                                                                         ║
// ║         sum(debits) == sum(credits)   for every voucher                 ║
// ║                                                                         ║
// ║  2. When a LOAN IS DISBURSED the shop gives out cash (or bank funds)   ║
// ║     and gains a receivable:                                             ║
// ║                                                                         ║
// ║         Dr  LoansReceivable   (asset ↑  — money is owed to us)         ║
// ║         Cr  Cash / Bank       (asset ↓  — money leaves our hands)      ║
// ║                                                                         ║
// ║  3. When a PAYMENT IS RECEIVED the shop collects cash and:             ║
// ║     • reduces the receivable by the principal portion                   ║
// ║     • recognises interest income                                        ║
// ║                                                                         ║
// ║         Dr  Cash / Bank       (asset ↑  — money comes in)              ║
// ║         Cr  LoansReceivable   (asset ↓  — debt is reduced)             ║
// ║         Cr  InterestIncome    (revenue ↑ — we earned interest)         ║
// ║                                                                         ║
// ║  4. Interest is always settled before principal.  This means the       ║
// ║     interestPortion and principalPortion passed into these helpers      ║
// ║     must already be computed by lib/paymentAllocator.ts.                ║
// ║                                                                         ║
// ╚═══════════════════════════════════════════════════════════════════════════╝
// ---------------------------------------------------------------------------

import type { AccountName } from "../models/LedgerEntry";

/** A ledger entry object ready to be inserted into the database. */
export interface LedgerEntryData {
  voucherNo: string;
  date: Date;
  account: AccountName;
  debit: number;
  credit: number;
}

// ---------------------------------------------------------------------------
// createLoanEntries
// ---------------------------------------------------------------------------

/**
 * Build the double-entry pair for a new loan disbursement.
 *
 * @param voucherNo   - Unique voucher identifier (e.g. "V-0001").
 * @param date        - Transaction date.
 * @param principal   - Loan principal amount.
 * @param paymentMode - "cash" or "bank" — determines which liability account
 *                      is credited.
 * @returns An array of exactly 2 {@link LedgerEntryData} objects whose debits
 *          and credits are guaranteed to balance.
 *
 * @example
 *   createLoanEntries("V-0001", new Date(), 10000, "cash")
 *   // → [
 *   //     { voucherNo: "V-0001", ..., account: "LoansReceivable", debit: 10000, credit: 0 },
 *   //     { voucherNo: "V-0001", ..., account: "Cash",            debit: 0,     credit: 10000 },
 *   //   ]
 *
 * @pure — no side effects, no database calls.
 */
export function createLoanEntries(
  voucherNo: string,
  date: Date,
  principal: number,
  paymentMode: "cash" | "bank"
): LedgerEntryData[] {
  if (principal <= 0) {
    throw new RangeError("principal must be positive");
  }

  // Determine the cash/bank account to credit.
  const cashOrBank: AccountName = paymentMode === "cash" ? "Cash" : "Bank";

  return [
    // Debit — an asset is created (money owed to us).
    {
      voucherNo,
      date,
      account: "LoansReceivable",
      debit: principal,
      credit: 0,
    },
    // Credit — cash or bank balance decreases.
    {
      voucherNo,
      date,
      account: cashOrBank,
      debit: 0,
      credit: principal,
    },
  ];
}

// ---------------------------------------------------------------------------
// createPaymentEntries
// ---------------------------------------------------------------------------

/**
 * Build the double-entry set for a repayment received from a customer.
 *
 * Depending on the split, this produces 2 or 3 entries:
 *   • Dr Cash / Bank        (full amountPaid)
 *   • Cr LoansReceivable     (principalPortion — may be 0)
 *   • Cr InterestIncome      (interestPortion  — may be 0)
 *
 * Entries with a zero portion are omitted so the ledger stays clean.
 *
 * @param voucherNo         - Unique voucher identifier.
 * @param date              - Transaction date.
 * @param amountPaid        - Total cash received from the customer.
 * @param interestPortion   - Part of the payment allocated to interest.
 * @param principalPortion  - Part of the payment allocated to principal.
 * @param paymentMode       - "cash" or "bank".
 * @returns An array of {@link LedgerEntryData} objects that balance.
 *
 * @pure — no side effects, no database calls.
 */
export function createPaymentEntries(
  voucherNo: string,
  date: Date,
  amountPaid: number,
  interestPortion: number,
  principalPortion: number,
  paymentMode: "cash" | "bank"
): LedgerEntryData[] {
  // ── Validate that the split adds up ───────────────────────────────────
  const allocatedTotal = interestPortion + principalPortion;
  // We use the allocated total (interest + principal) for the debit side,
  // because any overpayment beyond interest + principal is handled
  // separately (e.g. refunded or held on account).
  if (allocatedTotal <= 0) {
    throw new RangeError(
      "interestPortion + principalPortion must be positive"
    );
  }
  if (amountPaid < allocatedTotal) {
    throw new RangeError(
      "amountPaid cannot be less than interestPortion + principalPortion"
    );
  }

  const cashOrBank: AccountName = paymentMode === "cash" ? "Cash" : "Bank";

  const entries: LedgerEntryData[] = [
    // Debit — cash/bank increases by the amount actually allocated.
    {
      voucherNo,
      date,
      account: cashOrBank,
      debit: allocatedTotal,
      credit: 0,
    },
  ];

  // Credit — reduce the outstanding receivable by the principal portion.
  if (principalPortion > 0) {
    entries.push({
      voucherNo,
      date,
      account: "LoansReceivable",
      debit: 0,
      credit: principalPortion,
    });
  }

  // Credit — recognise interest revenue.
  if (interestPortion > 0) {
    entries.push({
      voucherNo,
      date,
      account: "InterestIncome",
      debit: 0,
      credit: interestPortion,
    });
  }

  return entries;
}
