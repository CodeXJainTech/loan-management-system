import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { authenticate, authorize } from "../middleware/auth";
import {
  checkEligibility,
  uploadSalarySlip,
  applyLoan,
  getMyLoan,
} from "../controllers/borrowerController";

// ensure upload dir exists
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const allowed = ["application/pdf", "image/jpeg", "image/png"];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Only PDF, JPG, PNG files are allowed"));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();

// all borrower routes require auth + borrower role
router.use(authenticate, authorize("borrower"));

router.post("/check-eligibility", checkEligibility);
router.post(
  "/upload-salary-slip",
  upload.single("salarySlip"),
  uploadSalarySlip,
);
router.post("/apply", applyLoan);
router.get("/loan", getMyLoan);

export default router;
