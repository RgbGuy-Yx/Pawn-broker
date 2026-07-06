import Link from "next/link";

export default function Home() {
  return (
    <div style={{ maxWidth: "800px", margin: "2rem auto", textAlign: "center" }}>
      <h1 style={{ fontSize: "2.5rem", fontWeight: 800, marginBottom: "1rem" }}>
        Pawn Broker Ledger Manager
      </h1>
      <p style={{ fontSize: "1.1rem", opacity: 0.8, marginBottom: "3rem" }}>
        Internal accounting and loan management system. Select an action below to get started.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1.5rem",
          marginTop: "1.5rem",
        }}
      >
        <Link href="/loans/new" className="box-card" style={{ display: "block", cursor: "pointer" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--accent-color)" }}>
            New Loan Disbursement
          </h2>
          <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
            Disburse a loan against pledged items, record the ledger entries, and create customer profiles.
          </p>
        </Link>

        <Link href="/loans" className="box-card" style={{ display: "block", cursor: "pointer" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--accent-color)" }}>
            All Loans Index
          </h2>
          <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
            Browse existing pawn loans, view customer names, current outstanding balances, and check repayment details.
          </p>
        </Link>

        <Link href="/daybook" className="box-card" style={{ display: "block", cursor: "pointer" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--accent-color)" }}>
            Day Book Ledger
          </h2>
          <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
            Audit double-entry accounting records, view debit/credit distributions, and verify balanced registers.
          </p>
        </Link>
      </div>
    </div>
  );
}
