import express from 'express';
import {
  getAllDonDatPhong,
  addDonDatPhong,
  approveDonDatPhong,
  rejectDonDatPhong,
  deleteDonDatPhong,
  getUserBookings,
  getAllBookingsByChuKhachSan,authenticateToken1,getRoomBookingStats,cancelBooking,refundDonDatPhong
} from '../controllers/donDatPhong';
import { authenticateToken } from '../middleware/authenticateToken';
const router = express.Router();
router.post('/don-dat-phong', addDonDatPhong);
router.get('/roomBooking/stats', authenticateToken, getRoomBookingStats);
router.get('/don-dat-phong',authenticateToken, getAllDonDatPhong);
router.put('/don-dat-phong/approve/:id', approveDonDatPhong);
router.put('/don-dat-phong/reject/:id', rejectDonDatPhong);
router.put("/don-dat-phong/refund/:id", authenticateToken, refundDonDatPhong);
router.delete('/don-dat-phong/:id', deleteDonDatPhong);
router.get('/my', authenticateToken1, getUserBookings);
router.get('/chu-khach-san/:chuKhachSanId/bookings', getAllBookingsByChuKhachSan);
router.delete('/bookings/:bookingId', authenticateToken1, cancelBooking);
export default router;
