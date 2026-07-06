// ---------------------------------------------------------------------------
// validation.ts — Zod schemas for input validation.
//
// These schemas validate user-supplied data BEFORE it hits Mongoose.
// Mongoose validators are a safety net; Zod is the primary gate.
//
// NOTE: Uses Zod v4 API — `error` replaces the v3 `required_error` param,
// and `z.enum()` accepts a `message` string directly.
// ---------------------------------------------------------------------------

import { z } from "zod";

// ── Customer ────────────────────────────────────────────────────────────────

/** Schema for creating a new customer. */
export const CreateCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Customer name is required"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required"),
  address: z
    .string()
    .trim()
    .optional()
    .default(""),
});

export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>;

// ── Loan ────────────────────────────────────────────────────────────────────

/**
 * Schema for creating a new loan.
 *
 * Validation rules:
 *   • principal > 0
 *   • interestRatePerMonth > 0
 *   • grossWeight >= stoneWeight
 *   • netWeight > 0  (checked via refinement since it's auto-calculated)
 */
export const CreateLoanSchema = z
  .object({
    customerId: z
      .string()
      .min(1, "Customer ID is required"),
    loanDate: z
      .coerce.date({ error: "Loan date is required" }),
    principal: z
      .number()
      .positive("Principal must be greater than 0"),
    interestRatePerMonth: z
      .number()
      .positive("Interest rate must be greater than 0"),
    itemName: z
      .string()
      .trim()
      .min(1, "Item name is required"),
    grossWeight: z
      .number()
      .nonnegative("Gross weight must be non-negative"),
    stoneWeight: z
      .number()
      .nonnegative("Stone weight must be non-negative")
      .default(0),
    estimatedValue: z
      .number()
      .nonnegative("Estimated value must be non-negative"),
    paymentMode: z.enum(["cash", "bank"], {
      message: "Payment mode must be 'cash' or 'bank'",
    }),
  })
  .refine((data) => data.grossWeight >= data.stoneWeight, {
    message: "Gross weight must be greater than or equal to stone weight",
    path: ["stoneWeight"],
  })
  .refine((data) => data.grossWeight - data.stoneWeight > 0, {
    message: "Net weight (grossWeight − stoneWeight) must be greater than 0",
    path: ["grossWeight"],
  });

export type CreateLoanInput = z.infer<typeof CreateLoanSchema>;

// ── Payment ─────────────────────────────────────────────────────────────────

/** Schema for recording a payment against a loan. */
export const CreatePaymentSchema = z.object({
  loanId: z
    .string()
    .min(1, "Loan ID is required"),
  paymentDate: z
    .coerce.date({ error: "Payment date is required" }),
  amountPaid: z
    .number()
    .positive("Amount paid must be greater than 0"),
  paymentMode: z.enum(["cash", "bank"], {
    message: "Payment mode must be 'cash' or 'bank'",
  }),
});

export type CreatePaymentInput = z.infer<typeof CreatePaymentSchema>;
