// routes/dichVuRoutes.js
import express from 'express';
import {
 createDestination,getAllDiaDiemDuLich,updateDestination,deleteDestination
} from '../controllers/Diadiemdulich';
import { upload } from '../middleware/upload';
const router = express.Router();

router.post('/diadiemdulich', upload.array('hinhAnh', 5), createDestination);
router.get('/diadiemdulich',getAllDiaDiemDuLich)
router.put('/diadiemdulich/:id', upload.array('hinhAnh', 5), updateDestination);
router.delete('/diadiemdulich/:id', deleteDestination);
export default router;
