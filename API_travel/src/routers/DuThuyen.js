import express from 'express';
import {
    addDuThuyen,
    getAllDuThuyen,
    getDuThuyenById,
    updateDuThuyen,
    deleteDuThuyen,
    getDiemDiVaDiemDen,
    getFilteredDuThuyen,
     authenticateToken ,
      authorizeRole,
      authenticateToken1 ,
      getRandomDuThuyen,
      toggleDuThuyenLock
  
} from '../controllers/DuThuyen';

const router = express.Router();

// Thêm du thuyền (có upload nhiều ảnh)
router.post('/duthuyen', authenticateToken, (req, res, next) => {
  console.log("📥 Route /duthuyen POST được gọi");
  next(); // cho phép tiếp tục vào controller
}, addDuThuyen);
// Lấy tất cả du thuyền
router.get('/duthuyen', authenticateToken , getAllDuThuyen);
router.get("/duthuyen/random", getRandomDuThuyen);
// Lấy du thuyền theo ID
router.get('/duthuyen/:id', getDuThuyenById);

// Cập nhật du thuyền
router.put('/duthuyen/:id',authenticateToken , updateDuThuyen);
router.put('/duthuyen/:id/lock', toggleDuThuyenLock);
// Xoá du thuyền
router.delete('/duthuyen/:id', deleteDuThuyen);

router.get('/diem-di-diem-den', getDiemDiVaDiemDen);
router.get('/select', getFilteredDuThuyen);
export default router;
