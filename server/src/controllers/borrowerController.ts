import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import User from "../models/User";
import Loan from "../models/Loan";
import { runBRE } from "../utils/bre";

// POST /api/borrower/check-eligibility
export const checkEligibility = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  const { pan, dob, monthlySalary, employmentMode } = req.body;

  if (!pan || !dob || !monthlySalary || !employmentMode) {
    res
      .status(400)
      .json({
        message: "All fields required: pan, dob, monthlySalary, employmentMode",
      });
    return;
  }

  const result = runBRE({
    pan,
    dob: new Date(dob),
    monthlySalary: Number(monthlySalary),
    employmentMode,
  });

  if (!result.eligible) {
    res.status(422).json({ eligible: false, reason: result.reason });
    return;
  }

  // persist profile on user
  await User.findByIdAndUpdate(req.userId, {
    pan: pan.toUpperCase(),
    dob: new Date(dob),
    monthlySalary: Number(monthlySalary),
    employmentMode,
    profileComplete: true,
  });

  res.json({ eligible: true });
};

// POST /api/borrower/upload-salary-slip  (multer attaches file)
export const uploadSalarySlip = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ message: "No file uploaded" });
    return;
  }
  // return relative path; stored on disk by multer
  res.json({ filePath: req.file.filename });
};

// POST /api/borrower/apply
export const applyLoan = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  const { amount, tenure, salarySlipPath } = req.body;

  if (!amount || !tenure || !salarySlipPath) {
    res
      .status(400)
      .json({ message: "amount, tenure and salarySlipPath are required" });
    return;
  }

  // check borrower profile complete
  const user = await User.findById(req.userId);
  if (!user || !user.profileComplete) {
    res
      .status(400)
      .json({ message: "Complete eligibility check before applying" });
    return;
  }

  // prevent duplicate active loan
  const existing = await Loan.findOne({
    borrowerId: req.userId,
    status: { $in: ["APPLIED", "SANCTIONED", "DISBURSED"] },
  });
  if (existing) {
    res
      .status(409)
      .json({ message: "You already have an active loan application" });
    return;
  }

  const P = Number(amount);
  const T = Number(tenure);
  const R = 12;
  const SI = parseFloat(((P * R * T) / (365 * 100)).toFixed(2));
  const totalRepayment = parseFloat((P + SI).toFixed(2));

  const loan = await Loan.create({
    borrowerId: req.userId,
    amount: P,
    tenure: T,
    interestRate: R,
    simpleInterest: SI,
    totalRepayment,
    salarySlipPath,
    status: "APPLIED",
    amountPaid: 0,
  });

  res.status(201).json(loan);
};

// GET /api/borrower/loan
export const getMyLoan = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  const loan = await Loan.findOne({ borrowerId: req.userId }).sort({
    createdAt: -1,
  });
  if (!loan) {
    res.status(404).json({ message: "No loan found" });
    return;
  }
  res.json(loan);
};
