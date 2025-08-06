import express from 'express';
import {
  createDatTour,
  getAllDatTours,
  getDatTourById,
  updateDatTour,
  deleteDatTour,
  getDatToursByUserId,
  updateTrangThaiThanhToan,
  getTongDoanhThu,
  getDatToursByDateRange,
  getMostBookedTours,
  getTotalParticipantsByTour,
  duyetDatTour,
  tuChoiDatTour
} from '../controllers/DatTour';

const router = express.Router();

router.post('/dattour', createDatTour);
router.get('/dattour', getAllDatTours);
router.get('/dattour/:id', getDatTourById);
router.put('/dattour/:id', updateDatTour);
router.delete('/dattour/:id', deleteDatTour);
router.get('/dattour/user/:userId', getDatToursByUserId);
router.put('/dattour/:id/thanh-toan', updateTrangThaiThanhToan);
router.get('/dattour/thong-ke/doanh-thu', getTongDoanhThu);
router.get('/dattour/loc/theo-ngay', getDatToursByDateRange);
router.get('/dattour/thong-ke/duoc-dat-nhieu', getMostBookedTours);
router.get('/dattour/thong-ke/so-nguoi', getTotalParticipantsByTour);
router.put('/dattour/:id/duyet', duyetDatTour);
router.put('/dattour/:id/tu-choi', tuChoiDatTour);

export default router;
