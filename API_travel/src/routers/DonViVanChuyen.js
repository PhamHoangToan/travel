import express from 'express';
import {
  registerDonViVanChuyen,
  loginDonViVanChuyen,
  getAllDonViVanChuyen,
  getDonViVanChuyenById,
  updateDonViVanChuyen,
  deleteDonViVanChuyen,
  updateDonViVanChuyenStatus,addDonViVanChuyen,changePassword
} from '../controllers/DonViVanChuyen';
import {authenticateDonViVanChuyen} from "../middleware/authenticateToken"
const router = express.Router();

router.post('/donvivanchuyen/register', registerDonViVanChuyen);
router.post('/donvivanchuyen/login', loginDonViVanChuyen);
router.post('/donvivanchuyen', addDonViVanChuyen);
router.get('/donvivanchuyen', getAllDonViVanChuyen);
router.get('/donvivanchuyen/:id', getDonViVanChuyenById);
router.put('/donvivanchuyen/:id', updateDonViVanChuyen);
router.delete('/donvivanchuyen/:id', deleteDonViVanChuyen);
router.patch('/donvivanchuyen/:id/status', updateDonViVanChuyenStatus);
router.post('/donvivanchuyen/change-password', authenticateDonViVanChuyen, changePassword);

export default router;
