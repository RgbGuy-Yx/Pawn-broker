# Pawn Broker

A full-stack web application for managing pawn broker operations, including loan disbursement, repayment tracking, customer management, and double-entry bookkeeping.

## Features

- **Loan Management** — Create, view, and track pawn loans with item details (weight, value) and configurable interest rates
- **Payment Processing** — Record repayments with automatic interest-first allocation and overpayment protection
- **Customer Management** — Auto-create and deduplicate customers by phone number
- **Day Book Ledger** — Full double-entry accounting audit trail with date-range filtering
- **Auto-Calculated Balances** — Real-time outstanding principal, accrued interest, and total payable amounts
- **Sequential Voucher Numbers** — Auto-generated (V-0001, V-0002, ...) for every transaction
- **Transaction Safety** — MongoDB transactions ensure data consistency on disbursements and payments
- **Dark Mode** — Automatic theme based on system preference
- **Input Validation** — Zod schema validation on all API inputs

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict mode) |
| UI | React 19 |
| Database | MongoDB (Mongoose ODM) |
| Validation | Zod |
| Styling | CSS Modules, CSS Custom Properties |

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas cluster (or local MongoDB instance)

### Setup

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd pawn-broker
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env.local` file in the project root with your MongoDB connection string:

   ```
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Dev | `npm run dev` | Start development server |
| Build | `npm run build` | Create production build |
| Start | `npm run start` | Start production server |
| Lint | `npm run lint` | Run ESLint |

## Project Structure

```
src/
├── app/                    # Next.js App Router pages and API routes
│   ├── page.tsx            # Homepage / dashboard
│   ├── loans/
│   │   ├── page.tsx        # Loans directory (table)
│   │   ├── new/page.tsx    # New loan disbursement form
│   │   └── [id]/page.tsx   # Loan details + repayment
│   ├── daybook/page.tsx    # Day book ledger view
│   └── api/                # Backend API routes
│       ├── loans/          # GET (list), POST (create), GET /:id
│       ├── payments/       # POST (record repayment)
│       └── daybook/        # GET (ledger entries)
├── lib/                    # Business logic (pure functions)
│   ├── interest.ts         # Simple interest calculator
│   ├── ledger.ts           # Double-entry bookkeeping helpers
│   ├── paymentAllocator.ts # Interest-first payment splitting
│   ├── validation.ts       # Zod schemas
│   └── voucher.ts          # Sequential voucher generator
├── models/                 # Mongoose schemas
│   ├── Customer.ts
│   ├── Loan.ts
│   ├── Payment.ts
│   └── LedgerEntry.ts
└── types/index.ts          # Central type re-exports
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/loans` | List all loans with customer data |
| `POST` | `/api/loans` | Create a new loan disbursement |
| `GET` | `/api/loans/[id]` | Get loan details with computed balances |
| `POST` | `/api/payments` | Record a repayment against a loan |
| `GET` | `/api/daybook` | Get ledger entries (optional `startDate`/`endDate` query params) |

## Business Rules

- **Interest Calculation** — Simple interest with daily proration on a 30-day month: `I = P × (R/100) × (D/30)`
- **Payment Allocation** — Interest is always settled before principal
- **Overpayment Protection** — Payments exceeding total dues are rejected
- **Auto-Close** — Loans are automatically closed when outstanding principal reaches zero
- **Voucher Numbers** — Sequential, zero-padded 4-digit format (V-0001 through V-9999)
- **Double-Entry** — Every transaction creates balanced debit/credit ledger entries

## License

ISC
