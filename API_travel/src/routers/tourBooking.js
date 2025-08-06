import express from 'express';

import { createTourBooking,authenticateToken,getAllTourBookings,approveTourBooking,cancelCarBooking,rejectTourBooking,getUserTourBookings,getTourBookingStats,cancelTourBooking,updatePaymentStatus } from '../controllers/tourBooking.js';

const router = express.Router();

// POST /tourBooking/create
router.post('/tourBooking/create', authenticateToken, createTourBooking);
router.get('/my-tour-bookings', authenticateToken, getUserTourBookings);
router.get('/tourBooking/my', authenticateToken, getAllTourBookings);
router.get('/tourBooking/stats', authenticateToken, getTourBookingStats);
router.patch("/tourBooking/:id/payment-status", updatePaymentStatus);
router.patch('/tourBooking/:id/approve', authenticateToken, approveTourBooking);
router.patch('/tourBooking/:id/reject', authenticateToken, rejectTourBooking);
router.delete('/tour-bookings/:id', authenticateToken, cancelTourBooking);

export default router;
