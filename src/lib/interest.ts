// ---------------------------------------------------------------------------
// interest.ts — Simple interest calculator with daily proration.
//
// Formula:
//   interest = principal × (ratePerMonth / 100) × (daysDiff / 30)
//
// We use 30-day months (banker's convention) so partial months are prorated
// proportionally.  For example, 15 days = 0.5 months of interest.
// ---------------------------------------------------------------------------

/**
 * Calculate simple interest accrued from the loan date up to a given date.
 *
 * @param principal      - The outstanding principal amount (currency units).
 * @param ratePerMonth   - Monthly interest rate as a percentage (e.g. 2 = 2 %).
 * @param loanDate       - The date the loan was disbursed.
 * @param asOfDate       - The date to compute interest up to (inclusive).
 * @returns The accrued interest rounded to 2 decimal places.
 *
 * @example
 *   // ₹10 000 at 2 %/month for 45 days (= 1.5 × 30-day months)
 *   calculateInterestTillDate(10000, 2, new Date("2025-01-01"), new Date("2025-02-15"))
 *   // → 300.00
 *
 * @pure — no side effects, no database calls.
 */
export function calculateInterestTillDate(
  principal: number,
  ratePerMonth: number,
  loanDate: Date,
  asOfDate: Date
): number {
  // ── Guard against invalid inputs ──────────────────────────────────────
  if (principal < 0) {
    throw new RangeError("principal must be non-negative");
  }
  if (ratePerMonth < 0) {
    throw new RangeError("ratePerMonth must be non-negative");
  }

  // ── Compute elapsed days ──────────────────────────────────────────────
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysDiff = Math.max(
    0,
    Math.floor(
      (asOfDate.getTime() - loanDate.getTime()) / msPerDay
    )
  );

  // ── Simple interest with 30-day-month proration ───────────────────────
  //    I = P × (R / 100) × (D / 30)
  const interest = principal * (ratePerMonth / 100) * (daysDiff / 30);

  // Round to 2 decimal places to avoid floating-point dust.
  return Math.round(interest * 100) / 100;
}
