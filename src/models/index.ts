// ---------------------------------------------------------------------------
// models/index.ts — Barrel export for all Mongoose models.
//
// Importing from "@/models" registers every model with Mongoose in one shot,
// which prevents "MissingSchemaError" when using .populate() on references
// whose model file hasn't been imported yet.
// ---------------------------------------------------------------------------

export { default as Customer } from "./Customer";
export { default as Loan } from "./Loan";
export { default as Payment } from "./Payment";
export { default as LedgerEntry } from "./LedgerEntry";
