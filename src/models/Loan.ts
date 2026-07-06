import mongoose, { Schema, Document, Model, Types } from "mongoose";

// ---------------------------------------------------------------------------
// Loan (Pledge) — the core entity linking a customer to the items they pledge.
//
// netWeight is *stored* on the document rather than computed on read.
// A pre-validate hook sets  netWeight = grossWeight − stoneWeight  so the
// value is persisted once and read cheaply thereafter.
// ---------------------------------------------------------------------------

/** Allowed disbursement / repayment modes. */
export const PAYMENT_MODES = ["cash", "bank"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

/** Lifecycle status of a loan. */
export const LOAN_STATUSES = ["active", "closed"] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

/** TypeScript interface describing a Loan document. */
export interface ILoan extends Document {
  /** Reference to the borrowing customer */
  customerId: Types.ObjectId;
  /** Date the loan was disbursed */
  loanDate: Date;
  /** Loan principal amount (currency units) */
  principal: number;
  /** Monthly simple-interest rate expressed as a percentage (e.g. 2 = 2 %) */
  interestRatePerMonth: number;
  /** Short description of the pledged item */
  itemName: string;
  /** Total weight of the item including stones (grams) */
  grossWeight: number;
  /** Weight of non-metal components like stones (grams) */
  stoneWeight: number;
  /** Pure metal weight — auto-calculated as grossWeight − stoneWeight (grams) */
  netWeight: number;
  /** Appraised market value of the item */
  estimatedValue: number;
  /** How the principal was disbursed */
  paymentMode: PaymentMode;
  /** Current lifecycle status */
  status: LoanStatus;
  /** Timestamp when the record was created */
  createdAt: Date;
}

const LoanSchema = new Schema<ILoan>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Customer reference is required"],
    },
    loanDate: {
      type: Date,
      required: [true, "Loan date is required"],
    },
    principal: {
      type: Number,
      required: [true, "Principal amount is required"],
      min: [0, "Principal must be non-negative"],
    },
    interestRatePerMonth: {
      type: Number,
      required: [true, "Interest rate is required"],
      min: [0, "Interest rate must be non-negative"],
    },
    itemName: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
    },
    grossWeight: {
      type: Number,
      required: [true, "Gross weight is required"],
      min: [0, "Gross weight must be non-negative"],
    },
    stoneWeight: {
      type: Number,
      required: true,
      min: [0, "Stone weight must be non-negative"],
      default: 0,
    },
    netWeight: {
      type: Number,
      required: true,
      min: [0, "Net weight must be non-negative"],
    },
    estimatedValue: {
      type: Number,
      required: [true, "Estimated value is required"],
      min: [0, "Estimated value must be non-negative"],
    },
    paymentMode: {
      type: String,
      enum: {
        values: PAYMENT_MODES,
        message: "Payment mode must be 'cash' or 'bank'",
      },
      required: [true, "Payment mode is required"],
    },
    status: {
      type: String,
      enum: {
        values: LOAN_STATUSES,
        message: "Status must be 'active' or 'closed'",
      },
      required: true,
      default: "active",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

// ---------------------------------------------------------------------------
// Pre-validate hook — auto-calculate netWeight so callers never need to
// supply it manually.  The value is *stored* in the document (not a virtual).
// ---------------------------------------------------------------------------
LoanSchema.pre("validate", function (next) {
  if (this.grossWeight != null && this.stoneWeight != null) {
    this.netWeight = this.grossWeight - this.stoneWeight;
  }
  next();
});

/**
 * Guard against model recompilation during Next.js hot-module-reload.
 */
const Loan: Model<ILoan> =
  mongoose.models.Loan || mongoose.model<ILoan>("Loan", LoanSchema);

export default Loan;
