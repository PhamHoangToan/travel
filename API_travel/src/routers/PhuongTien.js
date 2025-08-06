import express from 'express';
import {
  createPhuongTien,
  getAllPhuongTien,
  getPhuongTienById,
  updatePhuongTien,
  deletePhuongTien,
  getPhuongTienByDonViVanChuyen,
  updatePhuongTienTrangThai
} from '../controllers/PhuongTien.js';

const router = express.Router();

router.post('/phuongtien', createPhuongTien);
router.get('/phuongtien', getAllPhuongTien);
router.get('/phuongtien/:id', getPhuongTienById);
router.put('/phuongtien/:id', updatePhuongTien);
router.delete('/phuongtien/:id', deletePhuongTien);
router.get('/phuongtien/don-vi/:donViId', getPhuongTienByDonViVanChuyen);
router.patch('/phuongtien/:id/trang-thai', updatePhuongTienTrangThai);

export default router;
