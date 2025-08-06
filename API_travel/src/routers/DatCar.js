import express from 'express';
import {
    createBooking,
    getAllBookings,
    getBookingById,
    updateBooking,
    deleteBooking,
    getBookingsByUser,
    updatePaymentStatus,
    getBookings,
    updateBookingStatus,
    searchBookings,
    getCompletedBookingsByUser,
    cancelBooking,
    approveBooking,
    rejectBooking,authenticateToken,getUserCarBookings,getCarBookingStats,cancelCarBooking
} from '../controllers/DatCar';

const router = express.Router();

router.post('/carBooking/create', createBooking);
router.get('/carBooking', authenticateToken,getAllBookings);
router.get('/my-car-bookings', authenticateToken,getUserCarBookings);
router.get('/carBooking/stats', authenticateToken, getCarBookingStats);

router.get('/carBooking/:id', getBookingById);
router.put('/carBooking/:id', updateBooking);
router.delete('/carBooking/:id', deleteBooking);
router.get('/carBooking/user/:userId', getBookingsByUser);
router.patch('/carBooking/:id/payment-status', updatePaymentStatus);
router.get('/carBooking/filter', getBookings);
router.put('/carBooking/:id/status', updateBookingStatus);
router.get('/carBooking/search', searchBookings);
router.get('/carBooking/user/:userId/completed', getCompletedBookingsByUser);
router.patch('/carBooking/:id/cancel', cancelBooking);
router.patch('/carBooking/:id/approve', approveBooking);
router.patch('/carBooking/:id/reject', rejectBooking);
router.delete('/car-bookings/:id',authenticateToken, cancelCarBooking);

export default router;