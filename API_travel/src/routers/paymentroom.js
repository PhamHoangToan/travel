import express from "express";
const router = express.Router();
import { processMoMoPayment,handleMoMoCallback } from "../controllers/paymentroom";

router.post("/momo-hotel-payment", processMoMoPayment);
router.post("/momo-hotel-payment/callback", handleMoMoCallback);
export default router;
