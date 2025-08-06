// routes/checkout.js
import express from 'express';
import { previewCheckout1 } from '../controllers/checkoutController.js';
import { auth } from '../middleware/authenticateToken.js';

const router = express.Router();

router.post('/preview', auth, previewCheckout1);

export default router;