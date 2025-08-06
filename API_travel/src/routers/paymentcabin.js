import express from "express";
const router = express.Router();
import { processMoMoPayment,handleMoMoCallback } from "../controllers/paymentCanbin";

router.post("/momo-cabin-payment", processMoMoPayment);
router.post("/momo-cabin-payment/callback", handleMoMoCallback);
export default router;
