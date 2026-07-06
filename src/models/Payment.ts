import mongoose, { Schema, Document, Model, Types } from "mongoose";

// ---------------------------------------------------------------------------
// Payment — records every repayment made against a loan.
//
// Each payment is split into an interestPortion and a principalPortion.
// The split is determined by the business logic in lib/paymentAllocator.ts
// *before* the Payment document is created.
// ---------------------------------------------------------------------------

/** TypeScript interface describing a Payment document. */
export interface IPayment extends Document {
  /** Reference to the loan this payment is applied to */
  loanId: Types.ObjectId;
  /** Date the payment was received */
  paymentDate: Date;
  /** Total amount received from the customer */
  amountPaid: number;
  /** Portion of amountPaid allocated to accrued interest */
  interestPortion: number;
  /** Portion of amountPaid allocated to reducing the principal */
  principalPortion: number;
  /** Unique voucher identifier for this payment (e.g. "V-0001") */
  voucherNo: string;
  /** Timestamp when the record was created */
  createdAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    loanId: {
      type: Schema.Types.ObjectId,
      ref: "Loan",
      required: [true, "Loan reference is required"],
    },
    paymentDate: {
      type: Date,
      required: [true, "Payment date is required"],
    },
    amountPaid: {
      type: Number,
      required: [true, "Amount paid is required"],
      min: [0, "Amount paid must be non-negative"],
    },
    interestPortion: {
      type: Number,
      required: true,
      min: [0, "Interest portion must be non-negative"],
    },
    principalPortion: {
      type: Number,
      required: true,
      min: [0, "Principal portion must be non-negative"],
    },
    voucherNo: {
      type: String,
      required: [true, "Voucher number is required"],
      unique: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

/**
 * Guard against model recompilation during Next.js hot-module-reload.
 */
const Payment: Model<IPayment> =
  mongoose.models.Payment ||
  mongoose.model<IPayment>("Payment", PaymentSchema);

export default Payment;
