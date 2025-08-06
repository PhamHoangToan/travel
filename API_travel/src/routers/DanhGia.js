import express from "express";
import {
  taoDanhGia,
  layDanhGiaTheoPhong,
  layDanhGiaCuaKhach,
  xoaDanhGia,
  layDanhGiaTheoKS,
  layDanhGiaTheoCar,
  layDanhGiaTheoDuThuyen,
  layDanhGiaTheoTour

} from "../controllers/DanhGia.js";

const router = express.Router();
router.post('/danhgia', taoDanhGia);
router.get('/danhgia/hotel/:idKhachSan', layDanhGiaTheoKS);
router.get('/danhgia/car/:idCar', layDanhGiaTheoCar);
router.get('/danhgia/duthuyen/:idDuThuyen', layDanhGiaTheoDuThuyen);
router.get('/danhgia/tour/:idTour', layDanhGiaTheoTour);
router.get('/danhgia/:idKhachHang/:idKhachSan', layDanhGiaCuaKhach); // hoặc thêm các phiên bản khác

router.get("/danhgia/ks/:idKhachSan/khach/:idKhachHang", layDanhGiaCuaKhach);
router.delete("danhgia/:id", xoaDanhGia);

export default router;
