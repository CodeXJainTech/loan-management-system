# Loan Management System (LMS)

Full-stack MERN + Next.js assignment - Borrower portal + Operations dashboard with RBAC.

## Tech Stack

- **Frontend**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express.js + TypeScript
- **Database**: MongoDB + Mongoose
- **Auth**: JWT + bcrypt

---

## Setup & Run

### Prerequisites
- Node.js 18+
- MongoDB running locally on port 27017 (or provide a URI)

### 1. Clone & install

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### 2. Configure environment

```bash
# Server
cd server
cp .env.example .env
# Edit .env

# Client
cd ../client
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL
```

### 3. Seed the database

```bash
cd server
npm run seed
```

### 4. Run

```bash
# Terminal 1 - backend (port 5000)
cd server
npm run dev

# Terminal 2 - frontend (port 3000)
cd client
npm run dev
```

Open http://localhost:3000

---

## Login Credentials (all seeded)

| Role         | Email                  | Password        |
|--------------|------------------------|-----------------|
| Admin        | admin@lms.com          | Admin@123       |
| Sales        | sales@lms.com          | Sales@123       |
| Sanction     | sanction@lms.com       | Sanction@123    |
| Disbursement | disburse@lms.com       | Disburse@123    |
| Collection   | collection@lms.com     | Collection@123  |
| Borrower     | borrower@lms.com       | Borrower@123    |

---

## Architecture

### Database Collections

**Users** - name, email, password (hashed), role, pan, dob, monthlySalary, employmentMode, profileComplete

**Loans** - borrowerId, amount, tenure, interestRate, simpleInterest, totalRepayment, salarySlipPath, status, rejectionReason, amountPaid

**Payments** - loanId, utrNumber (unique), amount, date

### Loan Status Flow

```
APPLIED -> SANCTIONED -> DISBURSED -> CLOSED
      |-> REJECTED
```

### RBAC

| Role         | Access                        |
|--------------|-------------------------------|
| Borrower     | Apply portal only             |
| Sales        | /dashboard/sales              |
| Sanction     | /dashboard/sanction           |
| Disbursement | /dashboard/disbursement       |
| Collection   | /dashboard/collection         |
| Admin        | All dashboard modules         |

Enforced on both frontend (route guards) and backend (`authorize()` middleware, returns 403).

### Business Rule Engine (BRE)

Runs server-side only on POST `/api/borrower/check-eligibility`:

| Rule       | Condition                          |
|------------|------------------------------------|
| Age        | Must be 23–50                      |
| Salary     | >= Rs.25,000/month                 |
| PAN        | Regex: `^[A-Z]{5}[0-9]{4}[A-Z]$`  |
| Employment | Must not be Unemployed             |

### Interest Calculation

```
SI = (P × R × T) / (365 × 100)
Total Repayment = P + SI
R = 12% p.a., T in days
```

### API Routes

```
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

POST   /api/borrower/check-eligibility
POST   /api/borrower/upload-salary-slip
POST   /api/borrower/apply
GET    /api/borrower/loan

GET    /api/ops/sales
GET    /api/ops/sanction
POST   /api/ops/sanction/:id
GET    /api/ops/disbursement
POST   /api/ops/disbursement/:id
GET    /api/ops/collection
POST   /api/ops/collection/:id/payment
```

---

## Project Structure

```
lms/
├── server/
│   └── src/
│       ├── index.ts
│       ├── config/db.ts
│       ├── models/         User, Loan, Payment
│       ├── middleware/     auth.ts (authenticate + authorize)
│       ├── controllers/    authController, borrowerController, opsController
│       ├── routes/         auth, borrower, ops
│       └── utils/          bre.ts, seed.ts
└── client/
    ├── app/
    │   ├── page.tsx        (redirect)
    │   ├── login/
    │   ├── signup/
    │   ├── apply/          (4-step borrower flow)
    │   └── dashboard/
    │       ├── layout.tsx  (role-based nav)
    │       ├── sales/
    │       ├── sanction/
    │       ├── disbursement/
    │       └── collection/
    ├── context/AuthContext.tsx
    └── lib/  api.ts, types.ts
```
## 🔗 Links
 
- [Live Demo](https://youtu.be/778wLnNc8ak)
- [Demo Video](https://loan-management-system-lac.vercel.app)