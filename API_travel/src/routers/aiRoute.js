import express from 'express';
import { generatePlan } from '../controllers/aiController.js';
import { generateTripPlan } from '../controllers/aiTripController.js';
const router = express.Router();

router.post('/plan', generatePlan);
router.post('/ai/auto-plan', generateTripPlan);
export default router;
