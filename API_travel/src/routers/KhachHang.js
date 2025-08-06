import express from "express";
import {
    registerKhachHang,
    loginKhachHang,
    authenticateToken,
    getUserProfile,
    getAllKhachHang,
    getKhachHangById,
    addKhachHang,
    updateKhachHang,
    deleteKhachHang,
    updateCustomer,
    addFavoriteRoom,
    removeFavoriteRoom,
    
    addFavoriteCabin,
    removeFavoriteCabin,
    addFavoriteCar,
    removeFavoriteCar,
  getAllFavorites,
  addFavoriteFlight,
  removeFavoriteFlight,
  addTourToCart,
removeTourFromCart,
removeSeatFromCartFlight,
forgotPassword,
resetPassword,
validateCart
} from "../controllers/khachhang";

const router = express.Router();
router.post("/khachhang/register", registerKhachHang);
router.post("/khachhang/login", loginKhachHang);
router.get("/user/profile", authenticateToken, getUserProfile);
router.put('/:id', authenticateToken, updateCustomer);
router.get("/khachhang", getAllKhachHang);
router.get("/khachhang/:id", getKhachHangById);
router.post("/khachhang", addKhachHang);
router.put("/khachhang/:id", updateKhachHang);
router.delete("/khachhang/:id", deleteKhachHang);
router.post('/khachhang/:id/favorite', addFavoriteRoom);
router.delete('/khachhang/:id/favorite/:phongId', removeFavoriteRoom);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

router.post("/khachhang/:id/favorite-cabin/:cabinId", addFavoriteCabin);
router.delete("/khachhang/:id/favorite-cabin/:cabinId", removeFavoriteCabin);
router.post("/khachhang/:id/favorite-car/:carId",addFavoriteCar);
router.delete("/khachhang/:id/favorite-car/:carId", removeFavoriteCar);
router.post('/khachhang/:id/favorite-flight', addFavoriteFlight);
router.delete('/khachhang/:id/favorite-flight/:flightId', removeFavoriteFlight);

router.get('/khachhang/:id/favorites', getAllFavorites);
router.post("/khachhang/:id/cart-tour/:tourId/:optionId",addTourToCart);
router.delete("/khachhang/:id/cart-tour/:tourId/:optionId", removeTourFromCart);
router.patch('/khachhang/:id/favorite-flight/:flightId/remove-seat', removeSeatFromCartFlight);
router.get("/validate/:userId", validateCart);

export default router;
