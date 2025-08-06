import  Phong  from "../model/Phong.js";
import mongoose from "mongoose";
import multer from "multer";
import jwt from "jsonwebtoken";
import DonDatPhong from '../model/DonDatPhong.js';
import  {KhachSan}  from '../model/KhachSan.js';
// Cấu hình multer để lưu ảnh phòng
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});
const upload = multer({ storage: storage });
export const authenticateToken1 = (req, res, next) => {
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
// Middleware xác thực JWT
export const authenticateToken = (req, res, next) => {
    const token = req.headers["authorization"];
    if (!token) return res.status(401).json({ message: "Access denied. No token provided." });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "defaultsecret");
        req.user = decoded;
        next();
    } catch (err) {
        res.status(403).json({ message: "Invalid or expired token." });
    }
};

// Lấy tất cả loại phòng

export const getAllPhong = async (req, res) => {
  try {
    const userId = req.userId; 
    console.log("ID chủ khách sạn:", userId);
    const hotels = await KhachSan.find({ chuKhachSanId: userId }).select("_id");

    const hotelIds = hotels.map((hotel) => hotel._id);
    console.log("ID các khách sạn:", hotelIds);

    const rooms = await Phong.find({ idks: { $in: hotelIds } })
      .populate("idks", "tenKS")     // chỉ lấy tên khách sạn
      .populate("idLp", "tenLp");    // chỉ lấy tên loại phòng

    res.status(200).json(rooms);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách phòng:", error);
    res.status(500).json({ message: error.message });
  }
};


// Lấy loại phòng theo ID
export const getPhongById = async (req, res) => {
  const { id } = req.params;
  try {
      const phong = await Phong.findById(id)
          .populate("idks")       
          .populate("idLp", "tenLp");      

      if (!phong) return res.status(404).json({ message: "Phong not found" });
      res.status(200).json(phong);
  } catch (error) {
      res.status(500).json({ message: error.message });
  }
};

// Thêm loại phòng mới
export const addPhong = [
  upload.single("hinhAnhPhong"),
  async (req, res) => {
    try {
      const {
        tenPhong,
        mayLanh,
        wifi,
        gia,
        soLuongPhong,
        capacity,
        idks,
        idLp,
        availableDates // bạn có thể gửi danh sách ngày có thể đặt (nếu cần)
      } = req.body;

      if (!tenPhong || !gia || !soLuongPhong || !capacity || !idks || !idLp) {
        return res.status(400).json({ message: "Thiếu thông tin bắt buộc." });
      }

      const hinhAnhPhong = req.file ? req.file.filename : "";

      const newPhong = new Phong({
        tenPhong,
        mayLanh: mayLanh === 'true', // Nếu gửi từ form dưới dạng string
        wifi: wifi === 'true',
        gia,
        soLuongPhong,
        capacity,
        idks,
        idLp,
        hinhAnhPhong,
        availableDates: availableDates ? availableDates.map(d => new Date(d)) : [],
        bookedDates: [],
        isLocked: false
      });

      await newPhong.save();
      res.status(201).json(newPhong);
    } catch (error) {
      console.error("❌ Lỗi khi thêm phòng:", error);
      res.status(400).json({ message: error.message });
    }
  }
];

// Cập nhật loại phòng
export const updatePhong = [
  upload.single("hinhAnhPhong"),
  async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid ID format." });
    }

    try {
      const {
        tenPhong,
        gia,
        soLuongPhong,
        mayLanh,
        wifi,
        isLocked,
        capacity,
        idks,
        idLp,
        availableDates,
        bookedDates,
      } = req.body;

      const hinhAnhPhong = req.file ? req.file.filename : undefined;

      const updateData = {
        tenPhong,
        gia,
        soLuongPhong,
        mayLanh,
        wifi,
        isLocked,
        capacity,
        idks,
        idLp,
      };

      if (hinhAnhPhong) updateData.hinhAnhPhong = hinhAnhPhong;

      // Xử lý availableDates và bookedDates nếu có (chuyển từ string sang Date array nếu cần)
      if (availableDates) {
        try {
          updateData.availableDates = JSON.parse(availableDates).map(date => new Date(date));
        } catch (e) {
          console.warn("Invalid availableDates format, must be JSON array of dates.");
        }
      }

      if (bookedDates) {
        try {
          updateData.bookedDates = JSON.parse(bookedDates).map(date => new Date(date));
        } catch (e) {
          console.warn("Invalid bookedDates format, must be JSON array of dates.");
        }
      }

      const updatedPhong = await Phong.findByIdAndUpdate(id, updateData, {
        new: true,
      }).populate("idks").populate("idLp");

      if (!updatedPhong) {
        return res.status(404).json({ message: "Phong not found." });
      }

      res.json(updatedPhong);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: error.message || "Server error." });
    }
  }
];


export const lockPhong = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "ID không hợp lệ." });
  }

  try {
    const phong = await Phong.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!phong) {
      return res.status(404).json({ message: "Không tìm thấy phòng." });
    }

    res.json({ message: "Phòng đã được khóa.", data: phong });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getRoomsByHotelId = async (req, res) => {
  const { idks } = req.params;

  console.log("Received idks:", idks); // Debug ID nhận được từ frontend

  if (!mongoose.Types.ObjectId.isValid(idks)) {
    return res.status(400).json({ message: "Invalid hotel ID format." });
  }

  try {
    const rooms = await Phong.find({ idks: new mongoose.Types.ObjectId(idks) })
      .populate("idks", "tenKS")         
      .populate("idLp", "tenLp");        

    console.log("Rooms found:", rooms);

    if (!rooms || rooms.length === 0) {
      return res.status(404).json({ message: "No rooms found for this hotel." });
    }

    res.status(200).json(rooms);
  } catch (error) {
    console.error("Error fetching rooms:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getRoomsWithHotel = async (req, res) => {
    try {
      const rooms = await Phong.find()
        .populate('idks') // join với KhachSan
        .lean();
  
      const formattedRooms = rooms.map(room => {
        return {
          id: room._id,
          tenPhong: room.tenPhong,
          mayLanh: room.mayLanh,
          hinhAnhphong: room.hinhAnhphong,
          gia: room.gia,
          soLuongGiuong: room.soLuongGiuong,
          soLuongPhong: room.soLuongPhong,
          availableDates: room.availableDates,
          // Gán thông tin KhachSan
          khachSan: room.idks
            ? {
                id: room.idks._id,
                tenKhachSan: room.idks.tenKhachSan,
                diaChi: room.idks.diaChi,
                soSao: room.idks.soSao,
                hinhAnh: room.idks.hinhAnh
              }
            : null
        };
      });
  
      res.status(200).json({
        success: true,
        data: formattedRooms
      });
    } catch (error) {
      console.error(' Lỗi getRoomsWithHotel:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi server!'
      });
    }
  };

  export const getAvailableRooms = async (req, res) => {
  try {
    const { hotelId, startDate, endDate } = req.query;

    if (!hotelId || !startDate || !endDate) {
      return res.status(400).json({ message: "Missing required parameters" });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) {
      return res
        .status(400)
        .json({ message: "End date must be equal to or after start date" });
    }

    
    const rooms = await Phong.find({
      idks: hotelId,
      isLocked: false,
    }).populate("idLp");

    const availableRooms = [];

    for (const room of rooms) {
      const existingBooking = await DonDatPhong.findOne({
        roomId: room._id,
        status: { $ne: "rejected" },
        $or: [
          {
            startDate: { $lte: end },
            endDate: { $gte: start },
          },
        ],
      });

      if (!existingBooking) {
        availableRooms.push(room.toObject());
      }
    }

    res.json(availableRooms);
  } catch (error) {
    console.error("Error fetching available rooms:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
export const togglePhongLockStatus = async (req, res) => {
  const { id } = req.params;
  const { isLocked } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    const updatedPhong = await Phong.findByIdAndUpdate(
      id,
      { isLocked },
      { new: true }
    );
    if (!updatedPhong) {
      return res.status(404).json({ message: "Phòng không tồn tại." });
    }

    res.json({
      message: `Phòng đã được ${isLocked ? "khóa" : "mở khóa"}.`,
      data: updatedPhong,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};