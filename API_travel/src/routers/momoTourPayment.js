// routes/payment.js
import express from 'express';
import { processMoMoPaymentTour, handleMoMoTourCallback } from '../controllers/momoTourPayment';

const router = express.Router();

router.post('/momo-tour', processMoMoPaymentTour);
router.post('/momo-tour/callback', handleMoMoTourCallback);

export default router;
