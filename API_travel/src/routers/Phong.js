import express from "express";
import {
    addPhong,
    lockPhong,
    updatePhong,
    getAllPhong, 
    getPhongById,
    getRoomsByHotelId ,
    getRoomsWithHotel,
    getAvailableRooms,authenticateToken1,togglePhongLockStatus
} from "../controllers/Phong";

const router = express.Router();
router.get("/Phong", authenticateToken1,getAllPhong); 
router.get("/Phong/:id", getPhongById)
router.post("/Phong", addPhong);
router.put("/Phong/:id", updatePhong);
router.patch("/Phong/:id/lock", togglePhongLockStatus);
router.delete("/Phong/:id", lockPhong);
router.get("/hotel/:idks", getRoomsByHotelId);
router.get('/roomswithhotel', getRoomsWithHotel);
router.get('/available-rooms', getAvailableRooms);
export default router;
