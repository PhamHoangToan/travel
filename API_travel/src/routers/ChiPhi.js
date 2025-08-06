import express from 'express';
import {
  createChiPhi,
  getAllChiPhis,
  getChiPhiById,
  updateChiPhi,
  deleteChiPhi,
  getChiPhisByTourId,
  updateChiPhiStatus
} from '../controllers/ChiPhi';

const router = express.Router();

router.post('/chiphi', createChiPhi);
router.get('/chiphi', getAllChiPhis);
router.get('/chiphi/:id', getChiPhiById);
router.put('/chiphi/:id', updateChiPhi);
router.delete('/chiphi/:id', deleteChiPhi);
router.get('/chiphi/tour/:tourId', getChiPhisByTourId);
router.patch('/chiphi/:id/status', updateChiPhiStatus);

export default router;
