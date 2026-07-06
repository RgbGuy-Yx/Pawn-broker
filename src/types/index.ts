// ---------------------------------------------------------------------------
// types/index.ts — Re-exports and shared type aliases.
// ---------------------------------------------------------------------------

// ── Re-export model interfaces ──────────────────────────────────────────────
export type { ICustomer } from "../models/Customer";
export type { ILoan } from "../models/Loan";
export type { IPayment } from "../models/Payment";
export type { ILedgerEntry } from "../models/LedgerEntry";

// ── Re-export enum / literal types from models ──────────────────────────────
export type { PaymentMode, LoanStatus } from "../models/Loan";
export type { AccountName } from "../models/LedgerEntry";

// ── Re-export lib result types ──────────────────────────────────────────────
export type { AllocationResult } from "../lib/paymentAllocator";
export type { LedgerEntryData } from "../lib/ledger";

// ── Re-export validation input types ────────────────────────────────────────
export type {
  CreateCustomerInput,
  CreateLoanInput,
  CreatePaymentInput,
} from "../lib/validation";
