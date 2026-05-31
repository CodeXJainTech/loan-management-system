import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import {
  getSalesLeads,
  getSanctionQueue,
  sanctionDecision,
  getDisbursementQueue,
  disburseLoan,
  getCollectionQueue,
  recordPayment,
} from "../controllers/opsController";

const router = Router();

// all ops routes require auth
router.use(authenticate);

// Sales - sales + admin
router.get("/sales", authorize("sales", "admin"), getSalesLeads);

// Sanction - sanction + admin
router.get("/sanction", authorize("sanction", "admin"), getSanctionQueue);
router.post("/sanction/:id", authorize("sanction", "admin"), sanctionDecision);

// Disbursement - disbursement + admin
router.get(
  "/disbursement",
  authorize("disbursement", "admin"),
  getDisbursementQueue,
);
router.post(
  "/disbursement/:id",
  authorize("disbursement", "admin"),
  disburseLoan,
);

// Collection - collection + admin
router.get("/collection", authorize("collection", "admin"), getCollectionQueue);
router.post(
  "/collection/:id/payment",
  authorize("collection", "admin"),
  recordPayment,
);

export default router;
