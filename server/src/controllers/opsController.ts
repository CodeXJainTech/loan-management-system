import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import User from "../models/User";
import Loan from "../models/Loan";
import Payment from "../models/Payment";

// Sales
// GET /api/ops/sales - borrowers who registered but have no loan yet
export const getSalesLeads = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  const allBorrowers = await User.find({ role: "borrower" })
    .select("-password")
    .lean();

  const borrowersWithLoan = await Loan.distinct("borrowerId");
  const borrowerIdsWithLoan = borrowersWithLoan.map(String);

  const leads = allBorrowers.filter(
    (u) => !borrowerIdsWithLoan.includes(String(u._id)),
  );
  res.json(leads);
};

// Sanction
// GET /api/ops/sanction - APPLIED loans
export const getSanctionQueue = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  const loans = await Loan.find({ status: "APPLIED" })
    .populate("borrowerId", "-password")
    .sort({ createdAt: 1 })
    .lean();
  res.json(loans);
};

// POST /api/ops/sanction/:id - approve or reject
export const sanctionDecision = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  const { decision, rejectionReason } = req.body; // decision: 'approve' | 'reject'

  if (!["approve", "reject"].includes(decision)) {
    res.status(400).json({ message: "decision must be 'approve' or 'reject'" });
    return;
  }

  const loan = await Loan.findById(req.params.id);
  if (!loan) {
    res.status(404).json({ message: "Loan not found" });
    return;
  }
  if (loan.status !== "APPLIED") {
    res
      .status(400)
      .json({ message: "Only APPLIED loans can be sanctioned/rejected" });
    return;
  }

  if (decision === "reject") {
    if (!rejectionReason) {
      res
        .status(400)
        .json({ message: "rejectionReason is required when rejecting" });
      return;
    }
    loan.status = "REJECTED";
    loan.rejectionReason = rejectionReason;
  } else {
    loan.status = "SANCTIONED";
  }

  await loan.save();
  res.json(loan);
};

// Disbursement
// GET /api/ops/disbursement - SANCTIONED loans
export const getDisbursementQueue = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  const loans = await Loan.find({ status: "SANCTIONED" })
    .populate("borrowerId", "-password")
    .sort({ updatedAt: 1 })
    .lean();
  res.json(loans);
};

// POST /api/ops/disbursement/:id - mark as disbursed
export const disburseLoan = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  const loan = await Loan.findById(req.params.id);
  if (!loan) {
    res.status(404).json({ message: "Loan not found" });
    return;
  }
  if (loan.status !== "SANCTIONED") {
    res.status(400).json({ message: "Only SANCTIONED loans can be disbursed" });
    return;
  }

  loan.status = "DISBURSED";
  await loan.save();
  res.json(loan);
};

// Collection
// GET /api/ops/collection - DISBURSED loans with payment history
export const getCollectionQueue = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  const loans = await Loan.find({ status: "DISBURSED" })
    .populate("borrowerId", "-password")
    .sort({ updatedAt: 1 })
    .lean();

  // attach payments to each loan
  const result = await Promise.all(
    loans.map(async (loan) => {
      const payments = await Payment.find({ loanId: loan._id })
        .sort({ date: 1 })
        .lean();
      return { ...loan, payments };
    }),
  );

  res.json(result);
};

// POST /api/ops/collection/:id/payment - record a payment
export const recordPayment = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  const { utrNumber, amount, date } = req.body;

  if (!utrNumber || !amount || !date) {
    res
      .status(400)
      .json({ message: "utrNumber, amount and date are required" });
    return;
  }

  const loan = await Loan.findById(req.params.id);
  if (!loan) {
    res.status(404).json({ message: "Loan not found" });
    return;
  }
  if (loan.status !== "DISBURSED") {
    res
      .status(400)
      .json({ message: "Payments can only be recorded for DISBURSED loans" });
    return;
  }

  // duplicate UTR check
  const dupUTR = await Payment.findOne({ utrNumber: utrNumber.toUpperCase() });
  if (dupUTR) {
    res.status(409).json({ message: "UTR number already used" });
    return;
  }

  const outstanding = parseFloat(
    (loan.totalRepayment - loan.amountPaid).toFixed(2),
  );
  if (Number(amount) > outstanding) {
    res
      .status(400)
      .json({
        message: `Payment exceeds outstanding balance of ₹${outstanding}`,
      });
    return;
  }
  if (Number(amount) <= 0) {
    res.status(400).json({ message: "Payment amount must be positive" });
    return;
  }

  const payment = await Payment.create({
    loanId: loan._id,
    utrNumber: utrNumber.toUpperCase(),
    amount: Number(amount),
    date: new Date(date),
  });

  loan.amountPaid = parseFloat((loan.amountPaid + Number(amount)).toFixed(2));

  // auto-close when fully paid
  if (loan.amountPaid >= loan.totalRepayment) {
    loan.status = "CLOSED";
  }

  await loan.save();
  res.status(201).json({ payment, loan });
};
