import express from "express";
import {
  addCar,
  getAllCars,
  getCarById,
  updateCar,
  deleteCar,
getCarAvailability,
  getFilteredCars,getAllDiaDiemDon, findAvailableCars,findAvailableCars1, authenticateToken,getRandomCars,updateCarLockStatus
} from "../controllers/Car";
import { auth } from '../middleware/authenticateToken';
const router = express.Router();
// Các route cụ thể phải đặt TRƯỚC /:id
router.post('/car/search', findAvailableCars);
router.get("/car/available", findAvailableCars1);
router.get("/car/diadiem", getAllDiaDiemDon);
router.get("/car/random", getRandomCars);
router.get("/car/filters", getFilteredCars);
router.patch("/car/:id/lock", authenticateToken, updateCarLockStatus)
console.log("Đã đăng ký route GET /car");
// CRUD
router.get("/car", authenticateToken, getAllCars);

router.post("/car", authenticateToken, addCar);

// ⚠️ Cuối cùng mới là những route có param ID
router.get("/car/:id", getCarById);
router.put("/car/:id", updateCar);
router.delete("/car/:id", deleteCar);
router.get('/:carId/availability', auth, getCarAvailability);
export default router;