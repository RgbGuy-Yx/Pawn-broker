import mongoose, { Schema, Document, Model } from "mongoose";

// ---------------------------------------------------------------------------
// Customer — represents a person who pledges items for a pawn loan.
// ---------------------------------------------------------------------------

/** TypeScript interface describing a Customer document. */
export interface ICustomer extends Document {
  /** Full name of the customer */
  name: string;
  /** Primary contact phone number */
  phone: string;
  /** Residential / communication address (optional) */
  address?: string;
  /** Timestamp when the record was created */
  createdAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    // Disable Mongoose's built-in timestamps — we manage createdAt manually.
    timestamps: false,
  }
);

/**
 * Guard against model recompilation during Next.js hot-module-reload.
 * If the model already exists on the mongoose instance we reuse it;
 * otherwise we register it for the first time.
 */
const Customer: Model<ICustomer> =
  mongoose.models.Customer ||
  mongoose.model<ICustomer>("Customer", CustomerSchema);

export default Customer;
