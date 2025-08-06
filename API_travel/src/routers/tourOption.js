// routes/tourOptionRoutes.js
import express from 'express';
import { createTourOption, getTourOptionsByTourId, authenticateToken,getAllTourOptions } from '../controllers/TourOption.js';

const router = express.Router();
router.get('/tour-options', authenticateToken, getAllTourOptions);
router.post('/tour-options', createTourOption);
router.get('/tour-options/:tourId', getTourOptionsByTourId);

export default router;
