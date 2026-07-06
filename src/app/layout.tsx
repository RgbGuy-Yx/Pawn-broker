import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pawn Broker Portal",
  description: "Internal ledger and loan management application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <header className="app-header">
          <div className="header-container">
            <Link href="/" className="header-logo">
              Pawn Broker
            </Link>
            <nav className="header-nav">
              <Link href="/loans/new" className="nav-link">
                New Loan
              </Link>
              <Link href="/loans" className="nav-link">
                All Loans
              </Link>
              <Link href="/daybook" className="nav-link">
                Day Book
              </Link>
            </nav>
          </div>
        </header>
        <main className="app-main-layout">{children}</main>
      </body>
    </html>
  );
}
