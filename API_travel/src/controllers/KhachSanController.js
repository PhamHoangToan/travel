import { KhachSan } from "../model/KhachSan";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import DonDatPhong from "../model/DonDatPhong.js";
import Phong from "../model/Phong.js";
import jwt from "jsonwebtoken";
import { removeVietnameseTones } from "../utils/stringUtils"; // Tạo hàm xóa dấu nếu cần

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  console.log("Full Authorization Header:", authHeader); // Log full header
  const token = authHeader && authHeader.split(" ")[1]; // Lấy phần sau "Bearer "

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
// Cấu hình multer để upload ảnh
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}_${file.originalname}`);
  },
});

const upload = multer({ storage });

// Đặt phòng khách sạn
export const bookHotel = async (req, res) => {
  const { hotelId, startDate, endDate } = req.body;
  try {
    const hotel = await KhachSan.findById(hotelId);
    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    // (Logic kiểm tra phòng trống sẽ thêm sau)
    return res.status(200).json({ message: "Booking successful", hotel });
  } catch (error) {
    return res.status(500).json({ message: "Server error", error });
  }
};

// Lấy tất cả khách sạn
export const getAllKhachSan = async (req, res) => {
  try {
    const userId = req.userId; // 👤 ID người dùng từ token

    const data = await KhachSan.find({ chuKhachSanId: userId }).populate(
      "chuKhachSanId",
      "name email"
    );

    res.json(data);
  } catch (error) {
    console.error("Lỗi khi lấy khách sạn:", error);
    res.status(500).json({ message: error.message });
  }
};
export const getAllKhachSanDes = async (req, res) => {
  try {
    const data = await KhachSan.find().populate("chuKhachSanId", "name email");
    res.json(data);
  } catch (error) {
    console.error("Lỗi khi lấy khách sạn:", error);
    res.status(500).json({ message: error.message });
  }
};

// Lấy thông tin khách sạn theo ID
export const getKhachSanById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid ObjectId format." });
    }

    const data = await KhachSan.findById(id).populate("chuKhachSanId");
    if (!data) return res.status(404).json({ message: "Hotel not found." });

    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Thêm khách sạn (kèm upload ảnh)
export const addKhachSan = async (req, res) => {
  upload.single("hinhAnh")(req, res, async function (err) {
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    try {
      const {
        tenKS,
        diaChi,
        wifi,
        moTa,
        trangThai,
        gia,
        soPhong,
        soSao,
        kinhDo,
        viDo,
        chuKhachSanId,
      } = req.body;
      const hinhAnh = req.file ? req.file.filename : "";

      if (!chuKhachSanId || !mongoose.Types.ObjectId.isValid(chuKhachSanId)) {
        return res
          .status(400)
          .json({ message: "Invalid or missing chuKhachSanId." });
      }

      const newKhachSan = new KhachSan({
        tenKS,
        diaChi,
        wifi,
        moTa,
        trangThai,
        hinhAnh,
        gia,
        soPhong,
        soSao,
        kinhDo,
        viDo,
        chuKhachSanId,
      });

      await newKhachSan.save();

      res
        .status(201)
        .json({ message: "Hotel added successfully.", newKhachSan });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });
};

// Cập nhật khách sạn theo ID
export const updateKhachSan = async (req, res) => {
  upload.single("hinhAnh")(req, res, async function (err) {
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid ID format." });
    }

    try {
      const updateData = req.body;
      if (req.file) {
        updateData.hinhAnh = req.file.filename;
      }

      if (
        updateData.chuKhachSanId &&
        !mongoose.Types.ObjectId.isValid(updateData.chuKhachSanId)
      ) {
        return res.status(400).json({ message: "Invalid chuKhachSanId." });
      }

      const updatedHotel = await KhachSan.findByIdAndUpdate(id, updateData, {
        new: true,
      });

      if (!updatedHotel) {
        return res.status(404).json({ message: "Hotel not found." });
      }

      res.json(updatedHotel);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  });
};

// Xóa khách sạn
export const deleteKhachSan = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    const data = await KhachSan.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!data) {
      return res.status(404).json({ message: "Hotel not found." });
    }

    res.json({ message: "Hotel locked successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lấy danh sách ngày đặt phòng của 1 khách sạn
export const getBookingsByHotelId = async (req, res) => {
  const { id } = req.params;

  try {
    const bookings = await DonDatPhong.find({ hotelId: id });

    const bookedDates = bookings.map((booking) => ({
      startDate: booking.startDate,
      endDate: booking.ngayTra,
    }));

    res.status(200).json(bookedDates);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};
export const getAvailableHotels = async (req, res) => {
  try {
    const {
      destination,
      startDate,
      endDate,
      numAdults = 1,
      numChildren = 0,
    } = req.query;

    console.log("🔍 Query Params:", { destination, startDate, endDate });

    if (!destination || destination.trim() === "") {
      console.warn("⚠️ Destination is missing or empty");
      return res.status(400).json({ message: "Destination is required" });
    }

    if (!startDate || !endDate) {
      console.warn("⚠️ Missing startDate or endDate");
      return res
        .status(400)
        .json({
          message: "Vui lòng cung cấp khoảng thời gian (startDate, endDate)",
        });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    console.log("🗓️ Thời gian tìm phòng:", { start, end });

    const normalizedDestination = removeVietnameseTones(
      destination.trim()
    ).toLowerCase();
    console.log("📍 Địa điểm chuẩn hóa:", normalizedDestination);

    let hotels = await KhachSan.find({ isLocked: false }).lean();
    console.log(`🏨 Tìm thấy ${hotels.length} khách sạn chưa bị khóa`);

    const matchedHotels = hotels.filter((hotel) => {
      const normalizedAddress = removeVietnameseTones(
        hotel.diaChi || ""
      ).toLowerCase();
      return normalizedAddress.includes(normalizedDestination);
    });

    console.log(`✅ ${matchedHotels.length} khách sạn khớp với địa chỉ`);

    const hotelIds = matchedHotels.map((h) => h._id);
    const totalGuests = Number(numAdults) + Number(numChildren);
    if (totalGuests <= 0) {
      return res.status(400).json({ message: "Số lượng khách phải lớn hơn 0" });
    }

    const rooms = await Phong.find({
      idks: { $in: hotelIds },
      isLocked: false,
      capacity: { $gte: totalGuests },
      $or: [
        { bookedDates: { $exists: false } },
        { bookedDates: null },
        { bookedDates: { $size: 0 } },
        {
          bookedDates: {
            $not: {
              $elemMatch: {
                $gte: start,
                $lte: end,
              },
            },
          },
        },
      ],
    }).lean();

    console.log(
      `🛏️ Tìm thấy ${rooms.length} phòng trống trong khoảng thời gian`
    );

    const hotelsWithRooms = matchedHotels
      .map((hotel) => {
        const relatedRooms = rooms.filter(
          (room) => room.idks.toString() === hotel._id.toString()
        );
        const totalRooms = relatedRooms.reduce(
          (sum, room) => sum + (room.soLuongPhong || 0),
          0
        );

        return {
          ...hotel,
          totalRooms,
          roomTypes: relatedRooms,
        };
      })
      .filter((h) => h.totalRooms > 0);

    console.log(`✅ ${hotelsWithRooms.length} khách sạn còn phòng trống`);

    if (hotelsWithRooms.length > 0) {
      return res.status(200).json(hotelsWithRooms);
    }

    console.log(
      "🔁 Không tìm thấy phòng trống hoặc không khớp địa chỉ, tiến hành gợi ý..."
    );

    const suggestedHotels = hotels
      .filter((hotel) => {
        const address = removeVietnameseTones(hotel.diaChi || "").toLowerCase();
        return address.includes(normalizedDestination);
      })
      .slice(0, 5);

    if (suggestedHotels.length > 0) {
      return res.status(200).json({
        message: `Không còn phòng trống tại khu vực "${destination}", đây là một số khách sạn gợi ý khác trong cùng khu vực:`,
        suggestions: suggestedHotels,
      });
    }

    const fallbackHotels = hotels
      .filter((hotel) => {
        const address = removeVietnameseTones(hotel.diaChi || "").toLowerCase();
        return !address.includes(normalizedDestination);
      })
      .slice(0, 5);

    return res.status(200).json({
      message: `Không còn phòng trống tại "${destination}", đây là một số khách sạn ở khu vực khác:`,
      suggestions: fallbackHotels,
    });
  } catch (error) {
    console.error("❌ Lỗi khi lấy danh sách khách sạn:", error);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
};

export const getRandomKhachSan = async (req, res) => {
  try {
    const randomHotels = await KhachSan.aggregate([
      { $match: { isLocked: false } },
      { $sample: { size: 4 } },
    ]);
    res.status(200).json(randomHotels);
  } catch (error) {
    console.error("Lỗi khi lấy khách sạn ngẫu nhiên:", error);
    res
      .status(500)
      .json({ message: "Lỗi server khi lấy khách sạn ngẫu nhiên." });
  }
};
