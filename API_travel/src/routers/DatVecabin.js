import express from 'express';
import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
  getBookingsByUser,
  updatePaymentStatus,
  approveBooking,
  rejectBooking,
  getBookings,
  updateBookingStatus,
  searchBookings,
  getCompletedBookingsByUser,
  cancelBooking,authenticateToken,getUserCabinBookings,authenticateToken1,getCabinBookingStats,
  cancelCabinBooking,
  getAllBookingsByChuDuThuyen
} from '../controllers/DatVeCabin';

const router = express.Router();

router.post('/datveCabin', createBooking);
router.get('/my-cabin-bookings', authenticateToken1, getUserCabinBookings);
router.get('/datveCabin',authenticateToken, getAllBookings);
router.get("/cabinBooking/stats", authenticateToken, getCabinBookingStats);
router.get('/datveCabin/:id', getBookingById);
router.put('/datveCabin/:id', updateBooking);
router.delete('/datveCabin/:id', deleteBooking);
router.delete('/datcabin/cancel/:id', authenticateToken1, cancelCabinBooking);
router.get('/datveCabin/user/:userId', getBookingsByUser);
router.patch('/datveCabin/:id/payment-status', updatePaymentStatus);
router.patch('/datveCabin/:id/approve', approveBooking);
router.patch('/datveCabin/:id/reject', rejectBooking);
router.get('/datveCabin', getBookings); // Lấy danh sách đặt vé theo trạng thái, dùng query param ?status=Pending
router.patch('/datveCabin/:id/status', updateBookingStatus); // Cập nhật trạng thái đặt vé
router.get('/datveCabin/search', searchBookings); // Tìm kiếm đặt vé theo từ khóa ?keyword=...
router.get('/datveCabin/user/:userId/completed', getCompletedBookingsByUser); // Lấy đặt vé đã hoàn thành của 1 khách
router.patch('/datveCabin/:id/cancel', cancelBooking); // Hủy đặt vé (Pending, Confirmed)
router.get('/chuduthuyen/:chuDuThuyenId/bookings', getAllBookingsByChuDuThuyen);
export default router;
