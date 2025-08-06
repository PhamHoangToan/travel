// routes/protectedRoutes.js hoặc tương tự
import express from "express";
import { authenticateToken } from "../controllers/Car"

const router = express.Router();

router.get("/secret", authenticateToken, (req, res) => {
  res.json({ thongBao: `Xin chào user ${req.userId}, bạn đã xác thực!` });
});

export default router;
