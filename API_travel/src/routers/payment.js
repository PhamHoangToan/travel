import express from "express";
const router = express.Router();
import { processPayment,processMoMoPayment,handleMoMoCallback } from "../controllers/paymentController";

router.post("/success", processPayment);
router.post("/process-payment", processMoMoPayment);
router.post("/momo-payment/callback", handleMoMoCallback);
export default router;
