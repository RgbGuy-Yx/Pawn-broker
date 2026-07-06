"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";

interface IPayment {
  _id: string;
  paymentDate: string;
  amountPaid: number;
  interestPortion: number;
  principalPortion: number;
  voucherNo: string;
}

interface ILoan {
  _id: string;
  customerId: {
    _id: string;
    name: string;
    phone: string;
  } | string;
  loanDate: string;
  principal: number;
  interestRatePerMonth: number;
  itemName: string;
  grossWeight: number;
  stoneWeight: number;
  netWeight: number;
  estimatedValue: number;
  paymentMode: string;
  status: "active" | "closed";
}

interface LoanDetailsResponse {
  loan: ILoan;
  payments: IPayment[];
  principalPaid: number;
  interestPaid: number;
  balancePrincipal: number;
  interestTillDate: number;
  totalAmountPayable: number;
}

export default function LoanDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [details, setDetails] = useState<LoanDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Repayment form states
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMode, setPaymentMode] = useState("cash");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentFieldErrors, setPaymentFieldErrors] = useState<Record<string, string[]>>({});
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);

  const fetchDetails = async () => {
    try {
      const res = await fetch(`/api/loans/${id}`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("Loan not found");
        }
        throw new Error("Failed to load loan details");
      }
      const data = await res.json();
      setDetails(data);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentLoading(true);
    setPaymentError(null);
    setPaymentFieldErrors({});
    setPaymentSuccess(null);

    try {
      const payload = {
        loanId: id,
        amountPaid: parseFloat(amountPaid),
        paymentDate,
        paymentMode,
      };

      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.details && data.details.fieldErrors) {
          setPaymentFieldErrors(data.details.fieldErrors);
          throw new Error("Validation failed. Please correct the highlighted errors below.");
        }
        throw new Error(data.error || "Failed to submit repayment");
      }

      setPaymentSuccess("Payment successfully recorded! Recalculating balances...");
      setAmountPaid("");
      // Refresh the details
      await fetchDetails();
    } catch (err: any) {
      setPaymentError(err.message || "An error occurred");
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) return <p>Loading loan profile...</p>;
  if (error) {
    return (
      <div>
        <div style={{ marginBottom: "1.5rem" }}>
          <Link href="/loans" style={{ color: "var(--accent-color)", fontWeight: "600" }}>
            &larr; Back to Directory
          </Link>
        </div>
        <div className="alert-error">Error: {error}</div>
      </div>
    );
  }

  if (!details) return null;

  const {
    loan,
    payments,
    principalPaid,
    interestPaid,
    balancePrincipal,
    interestTillDate,
    totalAmountPayable,
  } = details;

  const customerName =
    typeof loan.customerId === "object" && loan.customerId !== null
      ? loan.customerId.name
      : "Unknown Customer";

  const customerPhone =
    typeof loan.customerId === "object" && loan.customerId !== null
      ? loan.customerId.phone
      : "-";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <Link href="/loans" style={{ color: "var(--accent-color)", fontWeight: "600" }}>
          &larr; Back to Directory
        </Link>
        <span
          style={{
            padding: "0.25rem 0.75rem",
            borderRadius: "0.25rem",
            fontSize: "0.85rem",
            fontWeight: 700,
            backgroundColor: loan.status === "active" ? "#dcfce7" : "#f1f5f9",
            color: loan.status === "active" ? "#166534" : "#475569",
          }}
        >
          {loan.status.toUpperCase()}
        </span>
      </div>

      <h1 className="page-title">Pawn Loan Details</h1>

      <div className="form-grid" style={{ marginBottom: "2rem" }}>
        {/* Left Card: Customer & Item Detail */}
        <div className="box-card" style={{ margin: 0 }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem", color: "var(--accent-color)" }}>
            Pledge Profile
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.95rem" }}>
            <p><strong>Customer Name:</strong> {customerName}</p>
            <p><strong>Phone Number:</strong> {customerPhone}</p>
            <p><strong>Pledged Item:</strong> {loan.itemName}</p>
            <p><strong>Gross / Stone Weight:</strong> {loan.grossWeight}g / {loan.stoneWeight}g</p>
            <p><strong>Net Metal Weight:</strong> {loan.netWeight}g</p>
            <p><strong>Estimated Market Value:</strong> ₹{loan.estimatedValue.toFixed(2)}</p>
            <p><strong>Disbursement Date:</strong> {new Date(loan.loanDate).toLocaleDateString()}</p>
            <p><strong>Disbursement Mode:</strong> {loan.paymentMode.toUpperCase()}</p>
          </div>
        </div>

        {/* Right Card: Financial position */}
        <div className="box-card" style={{ margin: 0 }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem", color: "var(--accent-color)" }}>
            Financial Position
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.95rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.35rem" }}>
              <span>Original Principal:</span>
              <strong>₹{loan.principal.toFixed(2)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.35rem" }}>
              <span>Principal Settled:</span>
              <span style={{ color: "#166534" }}>₹{principalPaid.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.35rem" }}>
              <span>Outstanding Principal:</span>
              <strong>₹{balancePrincipal.toFixed(2)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.35rem" }}>
              <span>Interest Paid to Date:</span>
              <span style={{ color: "#166534" }}>₹{interestPaid.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.35rem" }}>
              <span>Accrued Interest Due:</span>
              <span style={{ color: "#ef4444" }}>₹{interestTillDate.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.1rem", padding: "0.5rem 0", borderTop: "2px solid var(--accent-color)" }}>
              <span style={{ fontWeight: 700 }}>Total Amount Payable:</span>
              <strong style={{ color: "var(--accent-color)" }}>₹{totalAmountPayable.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="form-grid" style={{ alignItems: "start" }}>
        {/* Payment History Table */}
        <div className="box-card" style={{ margin: 0 }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem" }}>
            Repayment History
          </h2>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Voucher</th>
                  <th>Date</th>
                  <th>Amt Received</th>
                  <th>Interest Port.</th>
                  <th>Principal Port.</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <span
                        style={{
                          backgroundColor: "#eff6ff",
                          border: "1px solid #dbeafe",
                          padding: "0.15rem 0.4rem",
                          borderRadius: "0.25rem",
                          fontFamily: "monospace",
                          fontSize: "0.85rem",
                          fontWeight: 600,
                        }}
                      >
                        {p.voucherNo}
                      </span>
                    </td>
                    <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                    <td><strong>₹{p.amountPaid.toFixed(2)}</strong></td>
                    <td style={{ color: "#166534" }}>₹{p.interestPortion.toFixed(2)}</td>
                    <td style={{ color: "#166534" }}>₹{p.principalPortion.toFixed(2)}</td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "#64748b", padding: "2rem" }}>
                      No repayment history recorded for this loan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Receive Payment Form */}
        <div className="box-card" style={{ margin: 0 }}>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "1rem" }}>
            Receive Repayment
          </h2>

          {paymentError && <div className="alert-error">Error: {paymentError}</div>}
          {paymentSuccess && <div className="alert-success">{paymentSuccess}</div>}

          {loan.status === "closed" ? (
            <div style={{ backgroundColor: "#f1f5f9", padding: "1rem", borderRadius: "0.375rem", textAlign: "center", color: "#475569" }}>
              <strong>This loan has been fully settled and closed.</strong> No further payments can be recorded.
            </div>
          ) : (
            <form onSubmit={handlePaymentSubmit}>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div className="form-group">
                  <label htmlFor="paymentAmount">Amount Paid (₹) *</label>
                  <input
                    type="number"
                    id="paymentAmount"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="e.g. 250.00"
                    min="0.01"
                    step="0.01"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="repaymentDate">Payment Date *</label>
                  <input
                    type="date"
                    id="repaymentDate"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="repaymentMode">Payment Mode *</label>
                  <select
                    id="repaymentMode"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={paymentLoading || parseFloat(amountPaid) <= 0}
                  style={{ marginTop: "0.5rem" }}
                >
                  {paymentLoading ? "Saving Repayment..." : "Apply Repayment"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
