import express from "express";
import {
    registerChuDuThuyen,
    loginChuDuThuyen,
    authenticateToken,
    getUserProfile,
    getAllChuDuThuyen,
    getChuDuThuyenById,
    addChuDuThuyen,
    updateChuDuThuyen,
    lockChuDuThuyen,
    changePassword
} from "../controllers/ChuDuThuyen";
import {authenticateChuDuThuyen} from "../middleware/authenticateToken"
const router = express.Router();
router.post("/chuduthuyen/register", registerChuDuThuyen);
router.post("/chuduthuyen/login", loginChuDuThuyen);
router.get("/user/profile", authenticateToken, getUserProfile);
router.get("/chuduthuyen", getAllChuDuThuyen);
router.get("/chuduthuyen/:id", getChuDuThuyenById);
router.post("/chuduthuyen", addChuDuThuyen);
router.put("/chuduthuyen/:id", updateChuDuThuyen);
router.patch("/chuduthuyen/:id", lockChuDuThuyen);

router.post('/chuduthuyen/change-password', authenticateChuDuThuyen, changePassword);
export default router;