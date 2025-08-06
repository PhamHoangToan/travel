import express from "express";
import {
    registerChuKhachSan,
    loginChuKhachSan,
    authenticateToken,
    getUserProfile,
    getAllChuKhachSan,
    getChuKhachSanById,
    addChuKhachSan,
    updateChuKhachSan,
    deleteChuKhachSan,
    changePassword
} from "../controllers/ChuKhachSan";
import {authenticateJWT} from "../middleware/authenticateToken"
const router = express.Router();
router.post("/chukhachsan/register", registerChuKhachSan);
router.post("/chukhachsan/login", loginChuKhachSan);
router.get("/user/profile", authenticateToken, getUserProfile);
router.get("/chukhachsan", getAllChuKhachSan);
router.get("/chukhachsan/:id", getChuKhachSanById);
router.post("/chukhachsan", addChuKhachSan);
router.put("/chukhachsan/:id", updateChuKhachSan);
router.delete("/chukhachsan/:id", deleteChuKhachSan);
router.post('/chukhachsan/change-password', authenticateJWT, changePassword);

export default router;
