"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewLoanPage() {
  const router = useRouter();

  // Form State
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [loanDate, setLoanDate] = useState(new Date().toISOString().split("T")[0]);
  const [principal, setPrincipal] = useState("");
  const [interestRatePerMonth, setInterestRatePerMonth] = useState("2");
  const [itemName, setItemName] = useState("");
  const [grossWeight, setGrossWeight] = useState("");
  const [stoneWeight, setStoneWeight] = useState("0");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [success, setSuccess] = useState<boolean>(false);

  // Compute Net Weight dynamically
  const grossVal = parseFloat(grossWeight) || 0;
  const stoneVal = parseFloat(stoneWeight) || 0;
  const netWeight = grossVal - stoneVal;

  // Validation Warnings
  const weightWarning = stoneVal > grossVal;
  const isFormValid =
    customerName.trim() !== "" &&
    customerPhone.trim() !== "" &&
    itemName.trim() !== "" &&
    parseFloat(principal) > 0 &&
    parseFloat(interestRatePerMonth) > 0 &&
    grossVal > 0 &&
    !weightWarning &&
    netWeight > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setLoading(true);
    setError(null);
    setFieldErrors({});
    setSuccess(false);

    try {
      const payload = {
        // Use customerPhone as the temporary customerId token so the API finds or creates it
        customerId: customerPhone,
        customerName,
        customerPhone,
        customerAddress,
        loanDate,
        principal: parseFloat(principal),
        interestRatePerMonth: parseFloat(interestRatePerMonth),
        itemName,
        grossWeight: grossVal,
        stoneWeight: stoneVal,
        estimatedValue: parseFloat(estimatedValue) || 0,
        paymentMode,
      };

      const res = await fetch("/api/loans", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.details && data.details.fieldErrors) {
          setFieldErrors(data.details.fieldErrors);
          throw new Error("Validation failed. Please correct the highlighted errors below.");
        }
        throw new Error(data.error || "Failed to disburse loan");
      }

      setSuccess(true);
      // Redirect to the newly created loan details page after a small delay
      setTimeout(() => {
        router.push(`/loans/${data.loan._id}`);
      }, 1500);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "850px", margin: "0 auto" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <Link href="/loans" style={{ color: "var(--accent-color)", fontWeight: "600" }}>
          &larr; Back to List
        </Link>
      </div>

      <div className="box-card">
        <h1 className="form-title">Disburse New Loan</h1>

        {error && <div className="alert-error">Error: {error}</div>}
        {success && <div className="alert-success">Loan disbursed successfully! Redirecting to details...</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {/* Customer Details section */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem" }}>
                Customer Information
              </h2>
              <div className="form-group">
                <label htmlFor="name">Customer Full Name *</label>
                <input
                  type="text"
                  id="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  required
                />
                {fieldErrors.name && (
                  <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                    {fieldErrors.name.join(", ")}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="phone">Customer Phone Number *</label>
                <input
                  type="text"
                  id="phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  required
                />
                {(fieldErrors.phone || fieldErrors.customerId) && (
                  <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                    {(fieldErrors.phone || fieldErrors.customerId)?.join(", ")}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="address">Customer Address</label>
                <textarea
                  id="address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Street address, City"
                  rows={3}
                />
                {fieldErrors.address && (
                  <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                    {fieldErrors.address.join(", ")}
                  </span>
                )}
              </div>
            </div>

            {/* Loan details section */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, borderBottom: "1px solid var(--border-color)", paddingBottom: "0.25rem" }}>
                Loan & Item Details
              </h2>
              <div className="form-group">
                <label htmlFor="itemName">Item Description *</label>
                <input
                  type="text"
                  id="itemName"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. 22K Gold Chain"
                  required
                />
                {fieldErrors.itemName && (
                  <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                    {fieldErrors.itemName.join(", ")}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="principal">Loan Principal (₹) *</label>
                  <input
                    type="number"
                    id="principal"
                    value={principal}
                    onChange={(e) => setPrincipal(e.target.value)}
                    placeholder="1000"
                    min="1"
                    step="0.01"
                    required
                  />
                  {fieldErrors.principal && (
                    <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                      {fieldErrors.principal.join(", ")}
                    </span>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="interest">Interest Rate (% / Month) *</label>
                  <input
                    type="number"
                    id="interest"
                    value={interestRatePerMonth}
                    onChange={(e) => setInterestRatePerMonth(e.target.value)}
                    placeholder="2"
                    min="0.1"
                    step="0.1"
                    required
                  />
                  {fieldErrors.interestRatePerMonth && (
                    <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                      {fieldErrors.interestRatePerMonth.join(", ")}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", gap: "1rem" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="grossWeight">Gross Weight (g) *</label>
                  <input
                    type="number"
                    id="grossWeight"
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    placeholder="10.5"
                    min="0.01"
                    step="0.01"
                    required
                  />
                  {fieldErrors.grossWeight && (
                    <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                      {fieldErrors.grossWeight.join(", ")}
                    </span>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="stoneWeight">Stone Weight (g) *</label>
                  <input
                    type="number"
                    id="stoneWeight"
                    value={stoneWeight}
                    onChange={(e) => setStoneWeight(e.target.value)}
                    placeholder="0.0"
                    min="0"
                    step="0.01"
                    required
                  />
                  {fieldErrors.stoneWeight && (
                    <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                      {fieldErrors.stoneWeight.join(", ")}
                    </span>
                  )}
                </div>
              </div>

              {/* Dynamic live netWeight auto-updating */}
              <div
                style={{
                  backgroundColor: "var(--background)",
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  border: "1px dashed var(--border-color)",
                  fontSize: "0.9rem",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <strong>Calculated Net Metal Weight:</strong>
                <span style={{ fontWeight: 700, color: weightWarning ? "#ef4444" : "inherit" }}>
                  {netWeight.toFixed(2)} grams
                </span>
              </div>
              {weightWarning && (
                <small style={{ color: "#ef4444", marginTop: "-0.5rem" }}>
                  Warning: Stone weight cannot be greater than gross weight!
                </small>
              )}

              <div style={{ display: "flex", gap: "1rem" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="estimatedValue">Estimated Market Value (₹)</label>
                  <input
                    type="number"
                    id="estimatedValue"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    placeholder="1500"
                    min="0"
                    step="0.01"
                  />
                  {fieldErrors.estimatedValue && (
                    <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                      {fieldErrors.estimatedValue.join(", ")}
                    </span>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label htmlFor="paymentMode">Payment Mode *</label>
                  <select
                    id="paymentMode"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank</option>
                  </select>
                  {fieldErrors.paymentMode && (
                    <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                      {fieldErrors.paymentMode.join(", ")}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="loanDate">Disbursement Date *</label>
                <input
                  type="date"
                  id="loanDate"
                  value={loanDate}
                  onChange={(e) => setLoanDate(e.target.value)}
                  required
                />
                {fieldErrors.loanDate && (
                  <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                    {fieldErrors.loanDate.join(", ")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: "2rem" }}>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !isFormValid}
            >
              {loading ? "Disbursing..." : "Disburse Loan & Generate Ledger Entries"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
