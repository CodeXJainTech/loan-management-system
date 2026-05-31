export type Role = 'borrower' | 'admin' | 'sales' | 'sanction' | 'disbursement' | 'collection';

export type LoanStatus = 'APPLIED' | 'SANCTIONED' | 'REJECTED' | 'DISBURSED' | 'CLOSED';

export interface User {
  _id?: string;
  id: string;
  name: string;
  email: string;
  role: Role;
  pan?: string;
  dob?: string;
  monthlySalary?: number;
  employmentMode?: string;
  profileComplete?: boolean;
  createdAt?: string;
}

export interface Loan {
  _id: string;
  borrowerId: User | string;
  amount: number;
  tenure: number;
  interestRate: number;
  simpleInterest: number;
  totalRepayment: number;
  salarySlipPath: string;
  status: LoanStatus;
  rejectionReason?: string;
  amountPaid: number;
  createdAt: string;
  updatedAt: string;
  payments?: Payment[];
}

export interface Payment {
  _id: string;
  loanId: string;
  utrNumber: string;
  amount: number;
  date: string;
  createdAt: string;
}