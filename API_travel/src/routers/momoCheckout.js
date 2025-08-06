import express from 'express';
import { processMoMoCheckout, handleMoMoCheckoutCallback } from '../controllers/momoCheckout.js';

const router = express.Router();

router.post('/checkout/momo', processMoMoCheckout);
router.post('/checkout/momo/callback', handleMoMoCheckoutCallback);

export default router;
