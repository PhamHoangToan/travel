import express from 'express';
import {
  createLichTrinh,
  getAllLichTrinh,
  getLichTrinhById,
  updateLichTrinh,
  deleteLichTrinh,
  searchLichTrinh,
  updateLichTrinhStatus,
  getLichTrinhByYachtId,
  getUpcomingLichTrinh,
   getLichTrinh,
   updateLockStatus,
   updateLockStatus
} from '../controllers/LichTrinh';

const router = express.Router();

router.post('/lichtrinh', createLichTrinh);
router.patch("/lichtrinh/:id/lock", updateLockStatus);
router.get('/lichtrinh', getAllLichTrinh);
router.get('/lichtrinh/:id', getLichTrinhById);
router.put('/lichtrinh/:id', updateLichTrinh);
router.delete('/lichtrinh/:id', deleteLichTrinh);
router.get('/lichtrinh/search', searchLichTrinh);
router.patch('/lichtrinh/:id/status', updateLichTrinhStatus);
router.get('/lichtrinh/by-yacht/:yachtId', getLichTrinhByYachtId);
router.get('/lichtrinh/upcoming', getUpcomingLichTrinh);
router.get('/lich-trinh', getLichTrinh);

export default router;
