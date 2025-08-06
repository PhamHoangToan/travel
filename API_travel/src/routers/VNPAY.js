// paymentRoutes.js
import express from "express";
import {createPayment,createCabinVNPayPayment,handleVNPayCallback, createTourVNPayPayment,createVNPayCheckout} from  "../controllers/VNpayment";

const router = express.Router();


router.post('/create-payment', createPayment);
router.post('/vnpay/cabin/create-payment', createCabinVNPayPayment);
router.get('/vnpay_return', handleVNPayCallback);
router.post('/tourBooking/vnpay',  createTourVNPayPayment);
router.post('/vnpay/checkout', createVNPayCheckout);
export default router;