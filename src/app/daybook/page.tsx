"use client";

import { useState, useEffect } from "react";

interface ILedgerEntry {
  date: string;
  voucherNo: string;
  account: string;
  debit: number;
  credit: number;
}

interface DaybookResponse {
  entries: ILedgerEntry[];
  totals: {
    totalDebit: number;
    totalCredit: number;
  };
  balanced: boolean;
}

export default function DaybookPage() {
  const [data, setData] = useState<DaybookResponse | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLedger = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const res = await fetch(`/api/daybook?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to fetch daybook ledger");
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLedger();
  };

  return (
    <div>
      <h1 className="page-title">Day Book Ledger</h1>

      {/* Date Range Filter */}
      <div className="box-card" style={{ padding: "1.25rem", marginBottom: "1.5rem" }}>
        <form onSubmit={handleFilterSubmit} style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", alignItems: "flex-end" }}>
          <div className="form-group" style={{ flex: 1, minWidth: "150px" }}>
            <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--foreground)", opacity: 0.8 }}>Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ padding: "0.4rem" }}
            />
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: "150px" }}>
            <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--foreground)", opacity: 0.8 }}>End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ padding: "0.4rem" }}
            />
          </div>
          <button type="submit" className="btn-primary" style={{ width: "auto", padding: "0.5rem 1.5rem" }} disabled={loading}>
            {loading ? "Filtering..." : "Apply Filter"}
          </button>
        </form>
      </div>

      {error && <div className="alert-error">Error: {error}</div>}

      {loading && <p>Loading ledger registry...</p>}

      {!loading && !error && data && (
        <div className="box-card" style={{ padding: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <div>
              <strong>Register Status:</strong>{" "}
              {data.balanced ? (
                <span
                  style={{
                    backgroundColor: "#dcfce7",
                    color: "#166534",
                    padding: "0.25rem 0.75rem",
                    borderRadius: "9999px",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                  }}
                >
                  Balanced (Dr = Cr)
                </span>
              ) : (
                <span
                  style={{
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    padding: "0.25rem 0.75rem",
                    borderRadius: "9999px",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                  }}
                >
                  Not Balanced
                </span>
              )}
            </div>
            <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>
              Total Records: {data.entries.length}
            </div>
          </div>

          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Voucher No.</th>
                  <th>Account</th>
                  <th style={{ textAlign: "right" }}>Debit</th>
                  <th style={{ textAlign: "right" }}>Credit</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((entry, index) => (
                  <tr key={index}>
                    <td>{new Date(entry.date).toLocaleDateString()}</td>
                    <td>
                      <span
                        style={{
                          backgroundColor: "#eff6ff",
                          border: "1px solid #dbeafe",
                          color: "#1e40af",
                          padding: "0.15rem 0.4rem",
                          borderRadius: "0.25rem",
                          fontFamily: "monospace",
                          fontWeight: 600,
                          fontSize: "0.85rem",
                        }}
                      >
                        {entry.voucherNo}
                      </span>
                    </td>
                    <td>
                      <strong>{entry.account}</strong>
                    </td>
                    <td style={{ textAlign: "right", color: entry.debit > 0 ? "#166534" : "inherit" }}>
                      {entry.debit > 0 ? `₹${entry.debit.toFixed(2)}` : "-"}
                    </td>
                    <td style={{ textAlign: "right", color: entry.credit > 0 ? "#ef4444" : "inherit" }}>
                      {entry.credit > 0 ? `₹${entry.credit.toFixed(2)}` : "-"}
                    </td>
                  </tr>
                ))}
                {data.entries.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "#64748b", padding: "2rem" }}>
                      No transactions recorded in the daybook.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr style={{ backgroundColor: "var(--background)", fontWeight: 700, borderTop: "2px solid var(--border-color)" }}>
                  <td colSpan={3} style={{ padding: "1rem" }}>Total Balance Summary</td>
                  <td style={{ textAlign: "right", padding: "1rem", color: "#166534" }}>
                    ₹{data.totals.totalDebit.toFixed(2)}
                  </td>
                  <td style={{ textAlign: "right", padding: "1rem", color: "#ef4444" }}>
                    ₹{data.totals.totalCredit.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
