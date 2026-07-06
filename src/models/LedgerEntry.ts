import mongoose, { Schema, Document, Model, Types } from "mongoose";

// ---------------------------------------------------------------------------
// LedgerEntry — one half of a double-entry bookkeeping pair.
//
// Multiple LedgerEntry documents share the same voucherNo to form a
// balanced transaction (total debits == total credits within the voucher).
//
// Account names follow a simplified Chart of Accounts:
//   • Cash            — physical cash on hand
//   • Bank            — funds in the business bank account
//   • LoansReceivable — outstanding principal owed by borrowers
//   • InterestIncome  — revenue earned from interest charges
// ---------------------------------------------------------------------------

/** Allowed account names in the chart of accounts. */
export const ACCOUNT_NAMES = [
  "Cash",
  "Bank",
  "LoansReceivable",
  "InterestIncome",
] as const;
export type AccountName = (typeof ACCOUNT_NAMES)[number];

/** TypeScript interface describing a LedgerEntry document. */
export interface ILedgerEntry extends Document {
  /** Voucher identifier grouping related debit/credit entries */
  voucherNo: string;
  /** Transaction date */
  date: Date;
  /** Account being debited or credited */
  account: AccountName;
  /** Debit amount (0 when the entry is a credit) */
  debit: number;
  /** Credit amount (0 when the entry is a debit) */
  credit: number;
  /** Optional reference to the originating loan */
  relatedLoanId?: Types.ObjectId;
  /** Optional reference to the originating payment */
  relatedPaymentId?: Types.ObjectId;
  /** Timestamp when the record was created */
  createdAt: Date;
}

const LedgerEntrySchema = new Schema<ILedgerEntry>(
  {
    voucherNo: {
      type: String,
      required: [true, "Voucher number is required"],
      trim: true,
      // NOT unique — multiple entries share the same voucher.
    },
    date: {
      type: Date,
      required: [true, "Transaction date is required"],
    },
    account: {
      type: String,
      enum: {
        values: ACCOUNT_NAMES,
        message:
          "Account must be one of: Cash, Bank, LoansReceivable, InterestIncome",
      },
      required: [true, "Account name is required"],
    },
    debit: {
      type: Number,
      default: 0,
      min: [0, "Debit must be non-negative"],
    },
    credit: {
      type: Number,
      default: 0,
      min: [0, "Credit must be non-negative"],
    },
    relatedLoanId: {
      type: Schema.Types.ObjectId,
      ref: "Loan",
    },
    relatedPaymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

// Index on voucherNo for fast grouped lookups (not unique — see above).
LedgerEntrySchema.index({ voucherNo: 1 });

/**
 * Guard against model recompilation during Next.js hot-module-reload.
 */
const LedgerEntry: Model<ILedgerEntry> =
  mongoose.models.LedgerEntry ||
  mongoose.model<ILedgerEntry>("LedgerEntry", LedgerEntrySchema);

export default LedgerEntry;
