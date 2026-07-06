"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface ICustomer {
  _id: string;
  name: string;
  phone: string;
}

interface ILoan {
  _id: string;
  customerId: ICustomer | string;
  loanDate: string;
  principal: number;
  itemName: string;
  status: "active" | "closed";
}

export default function LoansIndex() {
  const [loans, setLoans] = useState<ILoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLoans() {
      try {
        const res = await fetch("/api/loans");
        if (!res.ok) {
          throw new Error("Failed to fetch loans list");
        }
        const data = await res.json();
        setLoans(data);
      } catch (err: any) {
        setError(err.message || "An error occurred while loading loans.");
      } finally {
        setLoading(false);
      }
    }
    fetchLoans();
  }, []);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h1 className="page-title">Pawn Loans Directory</h1>
        <Link href="/loans/new" className="btn-primary" style={{ width: "auto", display: "inline-block", padding: "0.5rem 1rem" }}>
          + Disburse New Loan
        </Link>
      </div>

      {loading && <p>Loading loans registry...</p>}
      {error && <div className="alert-error">Error: {error}</div>}

      {!loading && !error && (
        <div className="box-card" style={{ padding: "1.5rem" }}>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Pledged Item</th>
                  <th>Principal Amount</th>
                  <th>Loan Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => {
                  const customerName =
                    typeof loan.customerId === "object" && loan.customerId !== null
                      ? loan.customerId.name
                      : "Unknown Customer";

                  return (
                    <tr key={loan._id}>
                      <td>{customerName}</td>
                      <td>{loan.itemName}</td>
                      <td>₹{loan.principal.toFixed(2)}</td>
                      <td>{new Date(loan.loanDate).toLocaleDateString()}</td>
                      <td>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "0.2rem 0.5rem",
                            borderRadius: "0.25rem",
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            backgroundColor: loan.status === "active" ? "#dcfce7" : "#f1f5f9",
                            color: loan.status === "active" ? "#166534" : "#475569",
                          }}
                        >
                          {loan.status.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <Link
                          href={`/loans/${loan._id}`}
                          style={{
                            color: "var(--accent-color)",
                            fontWeight: "600",
                            textDecoration: "underline",
                          }}
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {loans.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "#64748b", padding: "2rem" }}>
                      No loans found in the system.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
