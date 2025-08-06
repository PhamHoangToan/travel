import  Car from "../model/Car";
import  DonViVanChuyen from "../model/DonViVanChuyen";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";
import DatCar from "../model/DatCar";
import jwt from "jsonwebtoken";
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log("Full Authorization Header:", authHeader); // Log full header
  const token = authHeader && authHeader.split(' ')[1]; // Lấy phần sau "Bearer "

  if (!token) {
    console.log("No token provided");
    return res.status(401).json({ thongBao: "Không có token." });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    console.log("JWT_SECRET:", process.env.JWT_SECRET);
    console.log("Token nhận được:", token);

    if (err) {
      console.log("Token verification error:", err);
      return res.status(403).json({ thongBao: "Token không hợp lệ." });
    }
    req.userId = user.id;
    next();
  });
};
// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for single image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '_' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/jfif"];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Chỉ cho phép hình ảnh JPEG, PNG, GIF, JFIF."));
    }
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Add a new Car
export const addCar = async (req, res) => {
  return upload.single("hinhAnh")(req, res, async function (err) {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ thongBao: `Lỗi tải lên: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ thongBao: `Lỗi tải lên: ${err.message}` });
    }

    try {
      const {
        tenXe,
        loaiXe,
        soChoNgoi,
        hanhLy,
        giaTheoNgay,
        thoiLuongGio,
        coTaiXe,
        diaDiemDon,
        ngayBatDau,
        ngayKetThuc,
      } = req.body;

      // Kiểm tra các trường bắt buộc
      if (
        !tenXe ||
        !loaiXe ||
        !soChoNgoi ||
        !hanhLy ||
        !giaTheoNgay ||
        !thoiLuongGio ||
        !req.file ||
        coTaiXe === undefined ||
        !diaDiemDon ||
        !ngayBatDau ||
        !ngayKetThuc
      ) {
        return res.status(400).json({ thongBao: "Thiếu các trường bắt buộc." });
      }

      // Kiểm tra định dạng số
      const soChoNgoiNum = parseInt(soChoNgoi);
      const hanhLyNum = parseInt(hanhLy);
      const giaTheoNgayNum = parseFloat(giaTheoNgay);
      const thoiLuongGioNum = parseInt(thoiLuongGio);

      if (
        isNaN(soChoNgoiNum) ||
        soChoNgoiNum < 1 ||
        isNaN(hanhLyNum) ||
        hanhLyNum < 0 ||
        isNaN(giaTheoNgayNum) ||
        giaTheoNgayNum < 0 ||
        isNaN(thoiLuongGioNum) ||
        thoiLuongGioNum < 0
      ) {
        return res.status(400).json({ thongBao: "Dữ liệu số không hợp lệ." });
      }

      // Kiểm tra ngày
      const startDate = new Date(ngayBatDau);
      const endDate = new Date(ngayKetThuc);
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return res.status(400).json({ thongBao: "Định dạng ngày không hợp lệ." });
      }
      if (endDate <= startDate) {
        return res.status(400).json({ thongBao: "Ngày kết thúc phải sau ngày bắt đầu." });
      }

      // Lấy donViVanChuyenId từ token
      const donViVanChuyenId = req.userId;
      if (!donViVanChuyenId) {
        return res.status(401).json({ thongBao: "Không tìm thấy thông tin đơn vị vận chuyển." });
      }

      // Kiểm tra đơn vị vận chuyển tồn tại
      const donVi = await DonViVanChuyen.findById(donViVanChuyenId);
      if (!donVi) {
        return res.status(404).json({ thongBao: "Đơn vị vận chuyển không tồn tại." });
      }

      const hinhAnh = `/uploads/${req.file.filename}`;

      const car = new Car({
        tenXe,
        loaiXe,
        hinhAnh,
        soChoNgoi: soChoNgoiNum,
        hanhLy: hanhLyNum,
        giaTheoNgay: giaTheoNgayNum,
        thoiLuongGio: thoiLuongGioNum,
        coTaiXe: coTaiXe === "true" || coTaiXe === true,
        diaDiemDon,
        ngayBatDau: startDate,
        ngayKetThuc: endDate,
        donViVanChuyenId,
      });

      await car.save();
      res.status(201).json({ thongBao: "Thêm xe thành công.", xe: car });
    } catch (error) {
      res.status(500).json({ thongBao: `Không thể thêm xe: ${error.message}` });
    }
  });
};

// Get all Cars
export const getAllCars = async (req, res) => {
  console.log("🚗 Đã vào hàm getAllCars");
  try {
    const userId = req.userId; // ID của đơn vị vận chuyển từ middleware

    if (!userId) {
      return res.status(401).json({ thongBao: "Không xác định được đơn vị vận chuyển." });
    }

    const data = await Car.find({ donViVanChuyenId: userId }).populate("donViVanChuyenId");

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ thongBao: `Không thể lấy danh sách xe: ${error.message}` });
  }
};


// Get Car by ID
export const getCarById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ thongBao: "ID không hợp lệ." });
    }
    const car = await Car.findById(id).populate("donViVanChuyenId");
    if (!car) {
      return res.status(404).json({ thongBao: "Không tìm thấy xe." });
    }
    res.status(200).json(car);
  } catch (error) {
    res.status(500).json({ thongBao: `Lỗi truy xuất: ${error.message}` });
  }
};

// Update Car
export const updateCar = async (req, res) => {
  return upload.single("hinhAnh")(req, res, async function (err) {
    if (err instanceof multer.MulterError || err) {
      return res.status(400).json({ thongBao: `Lỗi tải ảnh: ${err.message}` });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ thongBao: "ID không hợp lệ." });
    }

    try {
      const updateData = { ...req.body };

      if (req.file) {
        updateData.hinhAnh = `/uploads/${req.file.filename}`;
      }

      // Convert types
      if (updateData.soChoNgoi) updateData.soChoNgoi = parseInt(updateData.soChoNgoi);
      if (updateData.hanhLy) updateData.hanhLy = parseInt(updateData.hanhLy);
      if (updateData.giaTheoNgay) updateData.giaTheoNgay = parseFloat(updateData.giaTheoNgay);
      if (updateData.thoiLuongGio) updateData.thoiLuongGio = parseInt(updateData.thoiLuongGio);
      if (updateData.coTaiXe !== undefined) updateData.coTaiXe = updateData.coTaiXe === 'true' || updateData.coTaiXe === true;
      if (updateData.ngayBatDau) updateData.ngayBatDau = new Date(updateData.ngayBatDau);
      if (updateData.ngayKetThuc) updateData.ngayKetThuc = new Date(updateData.ngayKetThuc);

      const updatedCar = await Car.findByIdAndUpdate(id, updateData, { new: true });
      if (!updatedCar) {
        return res.status(404).json({ thongBao: "Không tìm thấy xe để cập nhật." });
      }

      res.status(200).json({ thongBao: "Cập nhật xe thành công.", xe: updatedCar });
    } catch (error) {
      res.status(500).json({ thongBao: `Không thể cập nhật: ${error.message}` });
    }
  });
};

// Delete Car
export const deleteCar = async (req, res) => {
  try {
    const { id } = req.params;
    const car = await Car.findById(id);

    if (!car) {
      return res.status(404).json({ thongBao: "Xe không tồn tại." });
    }

    car.isLocked = true;
    await car.save();

    res.status(200).json({ thongBao: "Đã khóa xe thành công." });
  } catch (error) {
    res.status(500).json({ thongBao: `Không thể khóa xe: ${error.message}` });
  }
};


// Get filtered Cars
export const getFilteredCars = async (req, res) => {
  try {
    const { loaiXe,  soChoNgoi, coTaiXe, ngayBatDau } = req.query;

    if (!loaiXe || !nhaCungCap || !soChoNgoi || coTaiXe === undefined || !ngayBatDau) {
      return res.status(400).json({ thongBao: 'Vui lòng cung cấp loaiXe,  soChoNgoi, coTaiXe và ngayBatDau.' });
    }

    const ngayBatDauChon = new Date(ngayBatDau);
    ngayBatDauChon.setHours(0, 0, 0, 0);

    const ngayTiepTheo = new Date(ngayBatDauChon);
    ngayTiepTheo.setDate(ngayBatDauChon.getDate() + 1);

    const ketQua = await Car.find({
      loaiXe,
      soChoNgoi: parseInt(soChoNgoi),
      coTaiXe: coTaiXe === 'true',
      ngayBatDau: { $gte: ngayBatDauChon, $lt: ngayTiepTheo },
    });

    res.json(ketQua);
  } catch (error) {
    console.error('Lỗi khi lọc xe:', error);
    res.status(500).json({ thongBao: 'Lỗi máy chủ' });
  }
};

export const getAllDiaDiemDon = async (req, res) => {
  try {
    const diaDiemDonList = await Car.find().select('diaDiemDon -_id'); 
    const danhSachDiaDiem = diaDiemDonList.map(item => item.diaDiemDon);
    const diaDiemKhongTrung = [...new Set(danhSachDiaDiem)];

    res.status(200).json(diaDiemKhongTrung); 
  } catch (error) {
    res.status(500).json({ message: 'Lỗi khi lấy địa điểm đón', error });
  }
};

export const findAvailableCars = async (req, res) => {
  try {
    const {
      diaDiemDon,
      coTaiXe,
      ngayBatDau,
      ngayKetThuc
    } = req.body;

    const startDate = new Date(ngayBatDau);
    const endDate = new Date(ngayKetThuc);

    const cars = await Car.find({
      diaDiemDon: { $regex: new RegExp(diaDiemDon, 'i') }, 
      coTaiXe: coTaiXe,
      ngayBatDau: { $lte: startDate },
      ngayKetThuc: { $gte: endDate },
    });

    res.status(200).json(cars);
  } catch (error) {
    console.error("Lỗi tìm xe:", error);
    res.status(500).json({ message: 'Lỗi server khi tìm xe' });
  }
};
export const findAvailableCars1 = async (req, res) => {
  try {
    const { location, pickup, dropoff, hasDriver } = req.query;
    console.log("[INPUT] location:", location, "| pickup:", pickup, "| dropoff:", dropoff, "| hasDriver:", hasDriver);

    if (!location || !pickup || !dropoff || hasDriver === undefined) {
      return res.status(400).json({ thongBao: "Thiếu thông tin lọc xe." });
    }

    const pickupDate = new Date(pickup + "Z");
    const dropoffDate = new Date(dropoff + "Z");
    console.log("[INFO] pickupDate:", pickupDate, "| dropoffDate:", dropoffDate);

    // Bước 1: Tìm carId đã được đặt trong khoảng thời gian giao nhau
    const bookedCars = await DatCar.find({
      $or: [
        {
          pickupDate: { $lt: dropoffDate },
          dropoffDate: { $gt: pickupDate },
        },
      ],
    }).select("carId");

    const bookedCarIds = bookedCars.map((dc) => dc.carId.toString());
    console.log("[BOOKED] Booked car IDs:", bookedCarIds);

    // Bước 2: Lấy danh sách xe chưa bị đặt và đúng tiêu chí
    const availableCars = await Car.find({
      diaDiemDon: { $regex: new RegExp(location, "i") },
      coTaiXe: hasDriver === "true",
      _id: { $nin: bookedCarIds },
      isLocked: false,
    });
    console.log("[AVAILABLE] Cars matching filter:", availableCars.length);

    if (availableCars.length > 0) {
      console.log("[RESULT] Trả về danh sách xe hợp lệ.");
      return res.json({ danhSachXe: availableCars });
    }

    // Gợi ý xe chưa được đặt, chia nhóm
    const suggestedCars = await Car.find({
      _id: { $nin: bookedCarIds },
      isLocked: false,
    });
    console.log("[SUGGESTION] Cars không bị đặt:", suggestedCars.length);

    const grouped = {
      cungDiaDiem: [],
      cungTaiXe: [],
      cungLoaiXe: {},
      khacHoanToan: [],
    };

    suggestedCars.forEach((car) => {
      const matchLocation = car.diaDiemDon
        .toLowerCase()
        .includes(location.toLowerCase());
      const matchDriver = car.coTaiXe === (hasDriver === "true");

      if (matchLocation && !matchDriver) {
        grouped.cungDiaDiem.push(car);
      } else if (!matchLocation && matchDriver) {
        grouped.cungTaiXe.push(car);
      } else if (matchLocation && matchDriver) {
        grouped.cungLoaiXe[car.loaiXe] = grouped.cungLoaiXe[car.loaiXe] || [];
        grouped.cungLoaiXe[car.loaiXe].push(car);
      } else {
        grouped.khacHoanToan.push(car);
      }
    });

    console.log("[SUGGESTION] Nhóm gợi ý:", {
      cungDiaDiem: grouped.cungDiaDiem.length,
      cungTaiXe: grouped.cungTaiXe.length,
      cungLoaiXe: Object.keys(grouped.cungLoaiXe),
      khacHoanToan: grouped.khacHoanToan.length,
    });

    return res.json({
      thongBao: "Không tìm thấy xe đúng tiêu chí. Gợi ý các nhóm xe khả dụng:",
      goiYXe: grouped,
    });
  } catch (error) {
    console.error("[ERROR] Lỗi tìm xe:", error);
    res.status(500).json({ thongBao: `Không thể tìm xe: ${error.message}` });
  }
};

export const getCarAvailability = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Vui lòng cung cấp startDate và endDate' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      return res.status(400).json({ message: 'startDate phải nhỏ hơn endDate' });
    }

    // 1. Lấy tất cả xe chưa bị khóa
    const availableCars = await Car.find({ isLocked: false });

    // 2. Lấy danh sách các carId đã bị đặt chồng lấn thời gian
    const overlappingBookings = await DatCar.find({
      status: { $ne: 'Cancelled' }, // trừ những đơn đã hủy
      $or: [
        {
          pickupDate: { $lte: end },
          dropoffDate: { $gte: start }
        }
      ]
    }).select('carId');

    const unavailableCarIds = overlappingBookings.map(b => b.carId.toString());

    // 3. Lọc ra những xe không nằm trong danh sách bị đặt trùng
    const filteredCars = availableCars.filter(car => !unavailableCarIds.includes(car._id.toString()));

    res.status(200).json(filteredCars);
  } catch (error) {
    console.error('Error fetching car availability:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};
export const getRandomCars = async (req, res) => {
  try {
    const cars = await Car.aggregate([{ $sample: { size: 3 } }]);
    res.status(200).json(cars);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách xe ngẫu nhiên:", error);
    res.status(500).json({ message: "Lỗi server khi lấy danh sách xe ngẫu nhiên." });
  }
};

export const updateCarLockStatus = async (req, res) => {
  const { id } = req.params;
  const { isLocked } = req.body;

  try {
    const updatedCar = await Car.findByIdAndUpdate(
      id,
      { isLocked },
      { new: true }
    );

    if (!updatedCar) {
      return res.status(404).json({ message: "Không tìm thấy xe" });
    }

    res.json(updatedCar);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi cập nhật trạng thái xe" });
  }
};