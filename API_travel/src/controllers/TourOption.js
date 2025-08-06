// controllers/tourOptionController.js
import TourOption from '../model/TourOption.js';
import jwt from "jsonwebtoken";
import Tour from '../model/Tour.js';
export const createTourOption = async (req, res) => {
  try {
    const { tourId, title, price } = req.body;

    if (!tourId || !title || price == null) {
      return res.status(400).json({ message: 'Thiếu dữ liệu bắt buộc.' });
    }

    const newOption = new TourOption({ tourId, title, price });
    const saved = await newOption.save();

    res.status(201).json(saved);
  } catch (error) {
    console.error('Lỗi tạo tour option:', error);
    res.status(500).json({ message: 'Lỗi máy chủ khi tạo tour option.' });
  }
};


export const getTourOptionsByTourId = async (req, res) => {
  try {
    const { tourId } = req.params;

    const options = await TourOption.find({ tourId });
    res.json(options);
  } catch (error) {
    console.error('Lỗi lấy tour options:', error);
    res.status(500).json({ message: 'Không thể lấy danh sách gói tour.' });
  }
};
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log("Full Authorization Header:", authHeader);

  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log("Không có token");
    return res.status(401).json({ thongBao: "Không có token." });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    console.log("JWT_SECRET:", process.env.JWT_SECRET);
    console.log("Token nhận được:", token);

    if (err) {
      console.log("Token không hợp lệ:", err.message);
      return res.status(403).json({ thongBao: "Token không hợp lệ." });
    }

    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  });
};
export const getAllTourOptions = async (req, res) => {
  console.log("Đã vào hàm getAllTourOptions");

  try {
    const userId = req.userId;
    if (!userId) {
      console.log("Không xác định được userId từ token");
      return res.status(401).json({ thongBao: "Không xác định được đơn vị vận chuyển." });
    }

    console.log("userId từ token:", userId);

    const tours = await Tour.find({ transportCompanyId: userId }, '_id');
    const tourIds = tours.map(tour => tour._id);

    console.log("Tìm thấy", tourIds.length, "tour");

    const options = await TourOption.find({ tourId: { $in: tourIds } }).populate('tourId', 'tourName');

    console.log("Số lượng TourOption:", options.length);

    return res.status(200).json(options);
  } catch (error) {
    console.error('Lỗi khi lấy TourOption:', error);
    return res.status(500).json({ thongBao: `Lỗi máy chủ khi lấy danh sách tùy chọn tour: ${error.message}` });
  }
};
