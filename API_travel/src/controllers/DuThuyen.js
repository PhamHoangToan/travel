import { DuThuyen } from "../model/DuThuyen";
import Cabin from '../model/Cabin.js';
import DatVeCabin from "../model/DatVeCabin";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";
import jwt from "jsonwebtoken";
import { authenticateToken, authorizeRole } from "./ChuDuThuyen"; // Adjust path as needed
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

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif","image/jfif"];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPEG, PNG, and GIF images are allowed."));
    }
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit per file
});

export const addDuThuyen = async (req, res) => {
  return upload.array('hinhAnh', 10)(req, res, async function (err) {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: `Lỗi tải ảnh: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ message: `Lỗi tải ảnh: ${err.message}` });
    }

    try {
      console.log("Token decoded từ middleware (req.userId):", req.userId);

      const {
        tenDuThuyen,
        diemDi,
        diemDen,
        thoiGianKhoiHanh,
        moTa,
        trangThai,
        gia,
        soCabin,
        soSao,
        tienNghi
      } = req.body;

      if (
        !tenDuThuyen ||
        !diemDi ||
        !diemDen ||
        !thoiGianKhoiHanh ||
        !gia ||
        !soCabin ||
        !soSao ||
        !req.files ||
        req.files.length === 0
      ) {
        return res.status(400).json({ message: "Thiếu các trường bắt buộc hoặc ảnh du thuyền." });
      }

      const giaNum = parseFloat(gia);
      const soCabinNum = parseInt(soCabin);
      const soSaoNum = parseInt(soSao);

      if (
        isNaN(giaNum) || giaNum < 0 ||
        isNaN(soCabinNum) || soCabinNum < 1 ||
        isNaN(soSaoNum) || soSaoNum < 1 || soSaoNum > 5
      ) {
        return res.status(400).json({ message: "Dữ liệu số không hợp lệ." });
      }

      const ngayKhoiHanh = new Date(thoiGianKhoiHanh);
      if (isNaN(ngayKhoiHanh.getTime())) {
        return res.status(400).json({ message: "Thời gian khởi hành không hợp lệ." });
      }

      const validStatuses = ["Đang hoạt động", "Bảo trì", "Ngưng hoạt động"];
      if (trangThai && !validStatuses.includes(trangThai)) {
        return res.status(400).json({ message: "Trạng thái không hợp lệ." });
      }

      const chuDuThuyenId = req.userId;
      console.log("chuDuThuyenId từ token:", chuDuThuyenId);

      if (!chuDuThuyenId || !mongoose.Types.ObjectId.isValid(chuDuThuyenId)) {
        return res.status(401).json({ message: "Không tìm thấy thông tin chủ du thuyền." });
      }

      const hinhAnh = req.files.map(file => `/uploads/${file.filename}`);

      const tienNghiArray = Array.isArray(tienNghi)
        ? tienNghi
        : typeof tienNghi === 'string'
          ? [tienNghi]
          : [];

      const duThuyen = new DuThuyen({
        tenDuThuyen,
        diemDi,
        diemDen,
        thoiGianKhoiHanh: ngayKhoiHanh,
        moTa: moTa || '',
        trangThai: trangThai || "Đang hoạt động",
        gia: giaNum,
        soCabin: soCabinNum,
        soSao: soSaoNum,
        tienNghi: tienNghiArray,
        hinhAnh,
        chuDuThuyenId,
        ngayTao: new Date()
      });

      await duThuyen.save();
      const populated = await DuThuyen.findById(duThuyen._id).populate('chuDuThuyenId');

      return res.status(201).json({ message: "Thêm du thuyền thành công.", duThuyen: populated });
    } catch (error) {
      console.error("Lỗi khi thêm du thuyền:", error);
      return res.status(500).json({ message: `Không thể thêm du thuyền: ${error.message}` });
    }
  });
};



// Get all DuThuyen
export const getAllDuThuyen = async (req, res) => {
  try {
    const userId = req.userId; // lấy từ middleware xác thực JWT

    const query = userId ? { chuDuThuyenId: userId } : {}; // nếu có userId thì lọc theo

    const data = await DuThuyen.find(query).populate("chuDuThuyenId", "tenChu email");
    res.status(200).json(data);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách du thuyền theo chủ:", error);
    res.status(500).json({ message: `Failed to retrieve du thuyền: ${error.message}` });
  }
};


// Get DuThuyen by ID
export const getDuThuyenById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid ObjectId format." });
    }

    const data = await DuThuyen.findById(id).populate("chuDuThuyenId");
    if (!data) {
      return res.status(404).json({ message: "Du thuyền not found." });
    }

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ message: `Failed to retrieve du thuyền: ${error.message}` });
  }
};

// Update DuThuyen
export const updateDuThuyen = async (req, res) => {
  authenticateToken(req, res, () => authorizeRole(['admin', 'yachtOwner'])(req, res, async () => {
    return upload.array('hinhAnh', 10)(req, res, async function (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: `Upload error: ${err.message}` });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }

      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid ID format.' });
      }

      try {
        const updateData = { ...req.body };

        // Handle image uploads
        if (req.files && req.files.length > 0) {
          updateData.hinhAnh = req.files.map((file) => `/uploads/${file.filename}`);
        }

        // Validate thoiGianKhoiHanh if provided
        if (updateData.thoiGianKhoiHanh && isNaN(Date.parse(updateData.thoiGianKhoiHanh))) {
          return res.status(400).json({ message: 'Invalid thoiGianKhoiHanh: must be a valid date.' });
        }
        if (updateData.thoiGianKhoiHanh) {
          updateData.thoiGianKhoiHanh = new Date(updateData.thoiGianKhoiHanh);
        }

        // Validate schema constraints
        if (updateData.soCabin && parseInt(updateData.soCabin) < 1) {
          return res.status(400).json({ message: 'soCabin must be at least 1.' });
        }
        if (updateData.soSao && (parseInt(updateData.soSao) < 1 || parseInt(updateData.soSao) > 5)) {
          return res.status(400).json({ message: 'soSao must be between 1 and 5.' });
        }
        if (updateData.trangThai && !['Đang hoạt động', 'Bảo trì', 'Ngưng hoạt động'].includes(updateData.trangThai)) {
          return res.status(400).json({ message: "Invalid trangThai: must be 'Đang hoạt động', 'Bảo trì', or 'Ngưng hoạt động'." });
        }
        if (updateData.tienNghi && !Array.isArray(updateData.tienNghi)) {
          return res.status(400).json({ message: 'tienNghi must be an array.' });
        }
        if (updateData.gia && parseFloat(updateData.gia) < 0) {
          return res.status(400).json({ message: 'gia must be at least 0.' });
        }

        // Convert numeric fields
        if (updateData.gia) updateData.gia = parseFloat(updateData.gia);
        if (updateData.soCabin) updateData.soCabin = parseInt(updateData.soCabin);
        if (updateData.soSao) updateData.soSao = parseInt(updateData.soSao);

        // Ensure chuDuThuyenId is from authenticated user
        const existingYacht = await DuThuyen.findById(id);
        if (!existingYacht) {
          return res.status(404).json({ message: 'Du thuyền not found.' });
        }

        // Check if user is authorized to update this yacht
        if (req.user.role !== 'admin' && existingYacht.chuDuThuyenId.toString() !== req.user.userId) {
          return res.status(403).json({ message: 'Unauthorized: You can only update your own yachts.' });
        }

        const updated = await DuThuyen.findByIdAndUpdate(id, updateData, { new: true }).populate('chuDuThuyenId');
        res.status(200).json({ message: 'Du thuyền updated successfully.', duThuyen: updated });
      } catch (error) {
        res.status(400).json({ message: `Failed to update du thuyền: ${error.message}` });
      }
    });
  }));
};

export const toggleDuThuyenLock = async (req, res) => {
  try {
    const { id } = req.params;
    const { isLocked } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid ID format.' });
    }

    const existingYacht = await DuThuyen.findById(id);
    if (!existingYacht) {
      return res.status(404).json({ message: 'Du thuyền không tồn tại.' });
    }

    existingYacht.isLocked = isLocked;

 
    existingYacht.trangThai = isLocked ? 'Ngưng hoạt động' : 'Đang hoạt động';

    await existingYacht.save();

    return res.status(200).json({
      message: `Du thuyền đã được ${isLocked ? 'khóa' : 'mở khóa'} thành công.`,
    });
  } catch (error) {
    console.error('Error toggling lock:', error);
    return res.status(500).json({
      message: 'Có lỗi xảy ra khi cập nhật trạng thái khóa/mở khóa.',
    });
  }
};

// Delete DuThuyen
export const deleteDuThuyen = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    const duThuyen = await DuThuyen.findById(id);
    if (!duThuyen) {
      return res.status(404).json({ message: "Du thuyền not found." });
    }

    if (duThuyen.isLocked) {
      return res.status(400).json({ message: "Du thuyền đã bị khóa trước đó." });
    }

    duThuyen.isLocked = true;
    await duThuyen.save();

    res.status(200).json({ message: "Du thuyền đã bị khóa thành công." });
  } catch (error) {
    res.status(500).json({ message: `Lỗi khi khóa du thuyền: ${error.message}` });
  }
};

export const getDiemDiVaDiemDen = async (req, res) => {
  try {
    const duThuyens = await DuThuyen.find({}, 'diemDi diemDen'); // chỉ lấy 2 trường này

    const diemDiList = duThuyens.map(item => item.diemDi);
    const diemDenList = duThuyens.map(item => item.diemDen);

    // Lọc trùng
    const uniqueDiemDi = [...new Set(diemDiList)];
    const uniqueDiemDen = [...new Set(diemDenList)];

    res.json({
      diemDi: uniqueDiemDi,
      diemDen: uniqueDiemDen,
    });
  } catch (error) {
    console.error('Lỗi lấy điểm đi/điểm đến:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
  
};
export const getFilteredDuThuyen = async (req, res) => {
  try {
    const { diemDi, diemDen, thoiGianKhoiHanh } = req.query;

    if (!diemDi || !diemDen || !thoiGianKhoiHanh) {
      return res.status(400).json({
        message: 'Vui lòng cung cấp đủ diemDi, diemDen và thoiGianKhoiHanh.',
      });
    }

    const selectedDate = new Date(thoiGianKhoiHanh);
    selectedDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(selectedDate);
    nextDay.setDate(selectedDate.getDate() + 1);

    const getAvailableCruises = async (query) => {
      const duThuyens = await DuThuyen.find({
        ...query,
        isLocked: false,
      });

      const availableCruises = [];

      for (const duThuyen of duThuyens) {
        const cabins = await Cabin.find({
          yachtId: duThuyen._id,
          status: 'Active',
        });

        const cabinIds = cabins.map((cabin) => cabin._id);

        const bookedCabins = await DatVeCabin.find({
          cabinId: { $in: cabinIds },
          status: { $ne: 'Cancelled' },
        })
          .populate({
            path: 'scheduleId',
            match: query.thoiGianKhoiHanh ? { thoiGianKhoiHanh: query.thoiGianKhoiHanh } : {},
            select: 'thoiGianKhoiHanh',
          })
          .select('cabinId scheduleId');

        const bookedCabinIds = new Set(
          bookedCabins
            .filter((b) => !query.thoiGianKhoiHanh || b.scheduleId)
            .map((b) => b.cabinId.toString())
        );

        const availableCabins = cabins.filter(
          (cabin) => !bookedCabinIds.has(cabin._id.toString())
        );

        if (availableCabins.length > 0) {
          availableCruises.push(duThuyen); // chỉ đẩy duThuyen nếu còn cabin
        }
      }

      return availableCruises;
    };

    // Bước 1: Tìm du thuyền phù hợp với yêu cầu người dùng
    const primaryResults = await getAvailableCruises({
      diemDi,
      diemDen,
      thoiGianKhoiHanh: { $gte: selectedDate, $lt: nextDay },
    });

    if (primaryResults.length > 0) {
      return res.json({ resultType: 'primary', data: primaryResults });
    }

    // Bước 2: Đề xuất du thuyền khác ngày (cùng điểm đi/đến)
    const suggestSameRoute = await getAvailableCruises({ diemDi, diemDen });

    if (suggestSameRoute.length > 0) {
      return res.json({
        resultType: 'suggestion_same_route',
        message: 'Không có du thuyền trong ngày bạn chọn, nhưng có ở ngày khác.',
        data: suggestSameRoute,
      });
    }

    // Bước 3: Đề xuất các du thuyền khác điểm đi/đến
    const suggestOtherRoutes = await getAvailableCruises({});

    if (suggestOtherRoutes.length > 0) {
      return res.json({
        resultType: 'suggestion_other_routes',
        message: 'Không có du thuyền phù hợp, nhưng có các hành trình khác khả dụng.',
        data: suggestOtherRoutes,
      });
    }

    // Bước 4: Không có gì cả
    return res.json({
      resultType: 'none',
      message: 'Không tìm thấy du thuyền nào khả dụng.',
      data: [],
    });
  } catch (error) {
    console.error('❌ Lỗi khi lọc du thuyền:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};

export const getRandomDuThuyen = async (req, res) => {
  try {
    const randomDuThuyens = await DuThuyen.aggregate([
      { $match: { isLocked: false } }, // chỉ lấy du thuyền chưa bị khóa
      { $sample: { size: 3 } }
    ]);
    res.status(200).json(randomDuThuyens);
  } catch (error) {
    console.error("Lỗi khi lấy du thuyền ngẫu nhiên:", error);
    res.status(500).json({ message: "Lỗi server khi lấy du thuyền." });
  }
};
