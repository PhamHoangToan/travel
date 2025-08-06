import express from 'express';
import { getAllFlightBookings,getUserFlightBookings,getFlightBookingRevenueStats,cancelFlightBooking } from '../controllers/Booking';
import { authenticateToken } from '../middleware/authenticateToken';
const router = express.Router();

router.get('/bookings', getAllFlightBookings);
router.get('/flightBooking/stats', authenticateToken, getFlightBookingRevenueStats);
router.get('/user/flight-bookings', authenticateToken, getUserFlightBookings);
router.delete('/flight-bookings/cancel/:id', authenticateToken, cancelFlightBooking);

export default router;
