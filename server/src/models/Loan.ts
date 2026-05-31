import mongoose, { Document, Schema } from "mongoose";

export type LoanStatus =
  | "APPLIED"
  | "SANCTIONED"
  | "REJECTED"
  | "DISBURSED"
  | "CLOSED";

export interface ILoan extends Document {
  borrowerId: mongoose.Types.ObjectId;
  amount: number;
  tenure: number; // in days
  interestRate: number; // fixed 12% p.a.
  simpleInterest: number;
  totalRepayment: number;
  salarySlipPath: string;
  status: LoanStatus;
  rejectionReason?: string;
  amountPaid: number;
  createdAt: Date;
  updatedAt: Date;
}

const LoanSchema = new Schema<ILoan>(
  {
    borrowerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    tenure: { type: Number, required: true },
    interestRate: { type: Number, default: 12 },
    simpleInterest: { type: Number, required: true },
    totalRepayment: { type: Number, required: true },
    salarySlipPath: { type: String, required: true },
    status: {
      type: String,
      enum: ["APPLIED", "SANCTIONED", "REJECTED", "DISBURSED", "CLOSED"],
      default: "APPLIED",
    },
    rejectionReason: { type: String },
    amountPaid: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model<ILoan>("Loan", LoanSchema);
