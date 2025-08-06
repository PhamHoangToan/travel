import express from "express";
import {
    getAllThanhPho,
    getThanhPhoById,
    addThanhPho,
    updateThanhPho,
    deleteThanhPho,
    getThanhPho
} from "../controllers/ThanhPho"; 
import { upload } from "../middleware/upload.js";
const router = express.Router();

router.get("/thanhpho", getAllThanhPho);  
router.get("/thanhpho/lock", getThanhPho);         
router.get("/thanhpho/:id", getThanhPhoById);   
//router.post("/thanhpho", addThanhPho);   
// router.put("/:id", updateThanhPho);      
router.put("/thanhpho/:id", upload.single("hinhAnh"), updateThanhPho);
  
router.delete("/thanhpho/:id", deleteThanhPho); 
router.post("/thanhpho", upload.single("hinhAnh"), addThanhPho);
export default router;
