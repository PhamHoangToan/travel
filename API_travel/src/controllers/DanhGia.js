import DanhGia from "../model/DanhGia.js";
import DonDatPhong from "../model/DonDatPhong.js";
import DatCar from "../model/DatCar.js";
import DatVeCabin from "../model/DatVeCabin.js";
import TourBooking from "../model/TourBooking.js";
import { DuThuyen } from "../model/DuThuyen.js";
import Cabin from "../model/Cabin.js";
import TourOption from "../model/TourOption.js";
import mongoose from "mongoose";
export const taoDanhGia = async (req, res) => {
  try {
    const {
      rating,
      binhLuan,
      idKhachHang,
      idKhachSan,
      idCar,
      idCabin,
      idTour,
      idDuThuyen,
    } = req.body;

    console.log("Dữ liệu nhận từ client:", req.body);

    // Đánh giá khách sạn
    if (idKhachSan) {
      console.log("Đánh giá khách sạn:", idKhachSan);
      const daDat = await DonDatPhong.findOne({
        userId: idKhachHang,
        hotelId: idKhachSan,
      });
      console.log("Đã đặt khách sạn?", daDat);

      if (!daDat)
        return res
          .status(403)
          .json({ success: false, message: "Bạn chưa đặt khách sạn này." });

      const daDanhGia = await DanhGia.findOne({ idKhachHang, idKhachSan });
      if (daDanhGia)
        return res.status(400).json({
          success: false,
          message: "Bạn đã đánh giá khách sạn này rồi.",
        });

      const danhGia = new DanhGia({
        rating,
        binhLuan,
        idKhachHang,
        idKhachSan,
      });
      await danhGia.save();
      return res.status(201).json({ success: true, data: danhGia });
    }

    // Đánh giá xe
    if (idCar) {
      console.log("Đánh giá xe:", idCar);
      const daDat = await DatCar.findOne({ userId: idKhachHang, carId: idCar });
      console.log("Đã đặt xe?", daDat);

      if (!daDat)
        return res
          .status(403)
          .json({ success: false, message: "Bạn chưa đặt xe này." });

      const daDanhGia = await DanhGia.findOne({ idKhachHang, idCar });
      if (daDanhGia)
        return res
          .status(400)
          .json({ success: false, message: "Bạn đã đánh giá xe này rồi." });

      const danhGia = new DanhGia({ rating, binhLuan, idKhachHang, idCar });
      await danhGia.save();
      return res.status(201).json({ success: true, data: danhGia });
    }

    // Đánh giá cabin
    if (idCabin) {
      console.log("Đánh giá cabin:", idCabin);
      const daDat = await DatVeCabin.findOne({
        userId: idKhachHang,
        cabinId: idCabin,
      });
      console.log("Đã đặt cabin?", daDat);

      if (!daDat)
        return res
          .status(403)
          .json({ success: false, message: "Bạn chưa đặt cabin này." });

      const daDanhGia = await DanhGia.findOne({ idKhachHang, idCabin });
      if (daDanhGia)
        return res
          .status(400)
          .json({ success: false, message: "Bạn đã đánh giá cabin này rồi." });

      const danhGia = new DanhGia({ rating, binhLuan, idKhachHang, idCabin });
      await danhGia.save();
      return res.status(201).json({ success: true, data: danhGia });
    }

    // Đánh giá du thuyền
    if (idDuThuyen) {
      console.log("Đánh giá du thuyền:", idDuThuyen);
      const cabins = await Cabin.find({ yachtId: idDuThuyen }, "_id");
      const cabinIds = cabins.map((c) => c._id);
      console.log("Cabin thuộc du thuyền:", cabinIds);

      const daDat = await DatVeCabin.findOne({
        userId: idKhachHang,
        cabinId: { $in: cabinIds },
      });
      console.log("Đã đặt cabin thuộc du thuyền?", daDat);

      if (!daDat) {
        return res.status(403).json({
          success: false,
          message: "Bạn chưa đặt cabin nào thuộc du thuyền này.",
        });
      }

      const daDanhGia = await DanhGia.findOne({ idKhachHang, idDuThuyen });
      if (daDanhGia) {
        return res.status(400).json({
          success: false,
          message: "Bạn đã đánh giá du thuyền này rồi.",
        });
      }

      const danhGia = new DanhGia({
        rating,
        binhLuan,
        idKhachHang,
        idDuThuyen,
      });
      await danhGia.save();
      console.log("Đánh giá du thuyền thành công:", danhGia);
      return res.status(201).json({ success: true, data: danhGia });
    }

    // Đánh giá tour

   if (idTour) {
  const options = await TourOption.find({ tourId: idTour }, "_id");
  const optionIds = options.map(opt => new mongoose.Types.ObjectId(opt._id));
  const objectUserId = new mongoose.Types.ObjectId(idKhachHang);

  const daDat = await TourBooking.findOne({
    userId: objectUserId,
    optionId: { $in: optionIds },
  });

  console.log("Đã đặt tour option?", daDat);

  if (!daDat) {
    return res.status(403).json({
      success: false,
      message: "Bạn chưa đặt bất kỳ gói nào của tour này.",
    });
  }

  const daDanhGia = await DanhGia.findOne({
    idKhachHang: objectUserId,
    idTour,
  });

  if (daDanhGia) {
    return res.status(400).json({
      success: false,
      message: "Bạn đã đánh giá tour này rồi.",
    });
  }

  const danhGia = new DanhGia({
    rating,
    binhLuan,
    idKhachHang: objectUserId,
    idTour,
    optionId: daDat.optionId,
  });

  await danhGia.save();

  return res.status(201).json({ success: true, data: danhGia });
}


    console.log("Thiếu thông tin đánh giá phù hợp");
    return res
      .status(400)
      .json({ success: false, message: "Thiếu dữ liệu loại đánh giá." });
  } catch (err) {
    console.error("Lỗi tạo đánh giá:", err);
    return res.status(500).json({
      success: false,
      message: "Lỗi tạo đánh giá",
      error: err.message,
    });
  }
};

// Lấy tất cả đánh giá theo phòng
export const layDanhGiaTheoKS = async (req, res) => {
  try {
    const { idKhachSan } = req.params;

    const danhGias = await DanhGia.find({ idKhachSan }).populate(
      "idKhachHang",
      "name email"
    );
    res.status(200).json({ success: true, data: danhGias });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy đánh giá",
      error: err.message,
    });
  }
};

// Lấy đánh giá của một khách hàng cho một phòng
export const layDanhGiaCuaKhach = async (req, res) => {
  try {
    const { idKhachSan, idKhachHang } = req.params;

    const danhGia = await DanhGia.findOne({ idKhachSan, idKhachHang });
    if (!danhGia) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy đánh giá" });
    }

    res.status(200).json({ success: true, data: danhGia });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy đánh giá",
      error: err.message,
    });
  }
};

// Xoá đánh giá
export const xoaDanhGia = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await DanhGia.findByIdAndDelete(id);
    if (!result) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy đánh giá" });
    }

    res.status(200).json({ success: true, message: "Đã xoá đánh giá" });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Lỗi xoá đánh giá",
      error: err.message,
    });
  }
};
export const layDanhGiaTheoCar = async (req, res) => {
  try {
    const { idCar } = req.params;
    const danhGias = await DanhGia.find({ idCar }).populate(
      "idKhachHang",
      "name email"
    );
    res.status(200).json({ success: true, data: danhGias });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy đánh giá",
      error: err.message,
    });
  }
};

export const layDanhGiaTheoDuThuyen = async (req, res) => {
  try {
    const { idDuThuyen } = req.params;

    const danhGias = await DanhGia.find({ idDuThuyen }).populate({
      path: "idKhachHang",
      select: "name", // chỉ lấy tên
    });

    res.status(200).json({ success: true, data: danhGias });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy đánh giá du thuyền",
      error: err.message,
    });
  }
};

export const layDanhGiaTheoTour = async (req, res) => {
  try {
    const { idTour } = req.params;

    const danhGias = await DanhGia.find({ idTour }).populate(
      "idKhachHang",
      "name email"
    );

    res.status(200).json({ success: true, data: danhGias });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy đánh giá tour",
      error: err.message,
    });
  }
};
