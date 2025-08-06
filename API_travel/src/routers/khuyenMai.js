import express from 'express';
import {
  themKhuyenMai,
  layTatCaKhuyenMai,
  layKhuyenMaiTheoId,
  capNhatKhuyenMai,
  xoaKhuyenMai,
  apDungKhuyenMai,
  layKhuyenMaiAdmin,
  layKhuyenMaiAdminHoacHotelOwner,
  layKhuyenMaiAdminHoacYachtOwner
} from '../controllers/khuyenMai';

import { verifyTokenAndRole } from '../middleware/authenticateToken';

const router = express.Router();
router.get('/khuyenmai/adminHotel', layKhuyenMaiAdminHoacHotelOwner);
router.get('/khuyenmai/adminYacht', layKhuyenMaiAdminHoacYachtOwner);
router.post('/khuyenmai', verifyTokenAndRole, themKhuyenMai);
router.put('/khuyenmai/:id', verifyTokenAndRole, capNhatKhuyenMai);
router.delete('/khuyenmai/:id', verifyTokenAndRole, xoaKhuyenMai);
router.get('/khuyenmai/admin', layKhuyenMaiAdmin);
router.get('/khuyenmai/adminAgency', layKhuyenMaiAdmin);
router.get('/khuyenmai', layTatCaKhuyenMai);
router.get('/khuyenmai/:id', layKhuyenMaiTheoId);
router.post('/khuyenmai/ap-dung', apDungKhuyenMai);

export default router;
