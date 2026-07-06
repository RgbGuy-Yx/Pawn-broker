// ---------------------------------------------------------------------------
// paymentAllocator.ts — Splits a customer payment into interest and principal.
//
// Business rule:
//   1. Interest is always settled first.
//   2. Whatever remains after interest reduces the outstanding principal.
//   3. If the payment exceeds interest + principal, the surplus is returned
//      as "overpayment" — it must NOT be applied to the principal.
//
// This is a pure function: no database calls, no side effects.
// ---------------------------------------------------------------------------

/** The result of allocating a payment across interest and principal. */
export interface AllocationResult {
  /** Amount applied to accrued interest */
  interestPortion: number;
  /** Amount applied to outstanding principal */
  principalPortion: number;
  /** Amount exceeding total dues — returned / held on account */
  overpayment: number;
}

/**
 * Allocate a customer payment to interest and principal.
 *
 * @param amountPaid    - The total amount the customer is paying.
 * @param interestDue   - Accrued interest that has not yet been paid.
 * @param principalDue  - Remaining outstanding principal on the loan.
 * @returns An {@link AllocationResult} whose parts always sum to `amountPaid`.
 *
 * @example
 *   allocatePayment(1500, 300, 10000)
 *   // → { interestPortion: 300, principalPortion: 1200, overpayment: 0 }
 *
 *   allocatePayment(12000, 300, 10000)
 *   // → { interestPortion: 300, principalPortion: 10000, overpayment: 1700 }
 *
 * @pure — no side effects, no database calls.
 */
export function allocatePayment(
  amountPaid: number,
  interestDue: number,
  principalDue: number
): AllocationResult {
  // ── Guard against invalid inputs ──────────────────────────────────────
  if (amountPaid < 0) {
    throw new RangeError("amountPaid must be non-negative");
  }
  if (interestDue < 0) {
    throw new RangeError("interestDue must be non-negative");
  }
  if (principalDue < 0) {
    throw new RangeError("principalDue must be non-negative");
  }

  let remaining = amountPaid;

  // ── Step 1: Settle interest first ─────────────────────────────────────
  const interestPortion = Math.min(remaining, interestDue);
  remaining -= interestPortion;

  // ── Step 2: Reduce principal with whatever is left ────────────────────
  // Never allocate more to principal than what is actually outstanding.
  const principalPortion = Math.min(remaining, principalDue);
  remaining -= principalPortion;

  // ── Step 3: Anything still remaining is overpayment ───────────────────
  const overpayment = Math.round(remaining * 100) / 100;

  return {
    interestPortion: Math.round(interestPortion * 100) / 100,
    principalPortion: Math.round(principalPortion * 100) / 100,
    overpayment,
  };
}
