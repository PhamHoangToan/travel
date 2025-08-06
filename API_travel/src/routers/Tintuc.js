import express from "express";
import {
    getAllTinTuc,
    getTinTucById,
    addTinTuc,
    updateTinTuc,
    deleteTinTuc
} from "../controllers/Tintuc.js";
import { upload } from "../middleware/upload.js";
const router = express.Router();

router.get("/tintuc", getAllTinTuc);
router.get("/tintuc/:id", getTinTucById);
router.post("/tintuc", upload.single('hinhAnh'), addTinTuc);
router.put("/tintuc/:id", upload.single('hinhAnh'), updateTinTuc);
router.delete("/tintuc/:id", deleteTinTuc);

export default router;
