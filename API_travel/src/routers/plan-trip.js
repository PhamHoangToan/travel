// routes/aiTripRouter.js
import express from 'express';
import { generateTripPlan } from '../controllers/aiTripController.js';

const router = express.Router();

router.post('/plan-trip', generateTripPlan);

export default router;
