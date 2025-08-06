import express from "express";
import {
  getAllLoaiPhong,
  getLoaiPhongById,
  addLoaiPhong,
  updateLoaiPhong,
  deleteLoaiPhong
} from "../controllers/LoaiPhong";

const router = express.Router();

router.get("/loaiphong", getAllLoaiPhong);
router.get("/loaiphong/:id", getLoaiPhongById);
router.post("/loaiphong", addLoaiPhong);
router.put("/loaiphong/:id", updateLoaiPhong);
router.delete("/loaiphong/:id", deleteLoaiPhong);

export default router;
