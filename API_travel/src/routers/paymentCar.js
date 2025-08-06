import express from "express";
const router = express.Router();
import { processMoMoPayment,handleMoMoCallback } from "../controllers/paymentCar";

router.post("/momo-car-payment", processMoMoPayment);
router.post("/momo-car-payment/callback", handleMoMoCallback);
export default router;
