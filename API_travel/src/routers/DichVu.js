// routes/dichVuRoutes.js
import express from 'express';
import {
  getAllDichVu,
  createDichVu,
  getDichVuByKhachSan,
  getDichVuByPhong,
  updateDichVu,
  deleteDichVu,
  toggleDichVuLockStatus
} from '../controllers/DichVu.js';

const router = express.Router();

router.post('/dichvu', createDichVu);
router.patch("/dichvu/:id/lock", toggleDichVuLockStatus);
router.get('/dichvu', getAllDichVu);
router.get('/dichvu/khachsan/:idKhachSan', getDichVuByKhachSan);
router.get('/dichvu/phong/:idPhong', getDichVuByPhong);
router.put('/dichvu/:id', updateDichVu);
router.delete('/dichvu/:id', deleteDichVu);

export default router;
