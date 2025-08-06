import Tour from '../model/Tour.js';
import mongoose from 'mongoose';
import DiaDiemDuLich from '../model/DiaDiemDuLich.js';
import jwt from "jsonwebtoken";
import DonViVanChuyen from '../model/DonViVanChuyen.js';
import ThanhPho from '../model/ThanhPho.js';
// Assuming multer is set up similarly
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
export const createTour = async (req, res) => {
  try {
    const {
      tourName,
      description,
      price,
      duration,
      startDate,
      endDate,
      departureLocation,
      availableSlots,
      scheduleId,
      destinationIds,
      guideName,
      status,
    } = req.body;

    // Kiểm tra các trường bắt buộc
    if (
      !tourName ||
      !description ||
      !price ||
      !duration ||
      !startDate ||
      !departureLocation ||
      !availableSlots ||
      !destinationIds ||
      !req.file
    ) {
      return res.status(400).json({ thongBao: "Thiếu các trường bắt buộc." });
    }

    const priceNum = parseFloat(price);
    const durationNum = parseInt(duration);
    const availableSlotsNum = parseInt(availableSlots);

    if (
      isNaN(priceNum) ||
      priceNum < 0 ||
      isNaN(durationNum) ||
      durationNum < 1 ||
      isNaN(availableSlotsNum) ||
      availableSlotsNum < 0
    ) {
      return res.status(400).json({ thongBao: "Dữ liệu số không hợp lệ." });
    }

    const startDateObj = new Date(startDate);
    let endDateObj;
    if (endDate) {
      endDateObj = new Date(endDate);
      if (isNaN(endDateObj.getTime()) || endDateObj <= startDateObj) {
        return res.status(400).json({ thongBao: "Ngày kết thúc không hợp lệ." });
      }
    }

    const transportCompanyId = req.userId;
    if (!transportCompanyId) {
      return res.status(401).json({ thongBao: "Không tìm thấy thông tin đơn vị vận chuyển." });
    }

    const donVi = await DonViVanChuyen.findById(transportCompanyId);
    if (!donVi) {
      return res.status(404).json({ thongBao: "Đơn vị vận chuyển không tồn tại." });
    }

    const imagePath = `/uploads/${req.file.filename}`;

    if (!Array.isArray(destinationIds) || destinationIds.length === 0) {
      return res.status(400).json({ thongBao: "Phải chọn ít nhất một điểm đến." });
    }

    const newTour = new Tour({
      tourName,
      description,
      image: imagePath,
      price: priceNum,
      duration: durationNum,
      startDate: startDateObj,
      endDate: endDateObj,
      departureLocation,
      availableSlots: availableSlotsNum,
      transportCompanyId,
      scheduleId: scheduleId || undefined,
      destinationIds,
      guideName: guideName || undefined,
      status: status || "Available",
    });

    const savedTour = await newTour.save();
    res.status(201).json({ thongBao: "Thêm tour thành công.", tour: savedTour });
  } catch (error) {
    console.error('Lỗi tạo tour:', error);
    res.status(500).json({ thongBao: `Không thể thêm tour: ${error.message}` });
  }
};

export const updateTour = async (req, res) => {
  try {
    const { filename } = req.file || {};
    const updateData = { ...req.body };
    if (filename) {
      updateData.image = `/uploads/tours/${filename}`;
    }
    const tour = await Tour.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!tour) return res.status(404).json({ error: 'Tour not found' });
    res.status(200).json(tour);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getAllTours = async (req, res) => {
  console.log("Đã vào hàm getAllTours");

  try {
    const userId = req.userId;
    if (!userId) {
      console.log("Không xác định được userId từ token");
      return res.status(401).json({ thongBao: "Không xác định được đơn vị vận chuyển." });
    }

    console.log("userId từ token:", userId);

    // Lấy danh sách tour của đơn vị vận chuyển
    const tours = await Tour.find({ transportCompanyId: userId })
      .populate('transportCompanyId', 'companyName')
      .populate('scheduleId')
      .populate('destinationIds', 'name');

    console.log("Số lượng tour tìm thấy:", tours.length);

    return res.status(200).json(tours);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách tour:", error);
    return res.status(500).json({ thongBao: `Lỗi máy chủ khi lấy danh sách tour: ${error.message}` });
  }
};


export const getTourById = async (req, res) => {
  try {
    const tour = await Tour.findById(req.params.id)
      .populate('transportCompanyId', 'companyName')
      .populate('scheduleId')
      .populate('destinationIds', 'name');
    if (!tour) return res.status(404).json({ error: 'Tour not found' });
    res.status(200).json(tour);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};



export const deleteTour = async (req, res) => {
  try {
    const tour = await Tour.findByIdAndUpdate(
      req.params.id,
      { isLocked: true },
      { new: true }
    );

    if (!tour) {
      return res.status(404).json({ error: 'Tour not found' });
    }

    res.status(200).json({ message: 'Tour has been locked (soft deleted)' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const getToursByTransportCompany = async (req, res) => {
  try {
    const tours = await Tour.find({ transportCompanyId: req.params.transportCompanyId });
    res.status(200).json(tours);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateTourStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Available', 'Full', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const tour = await Tour.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!tour) return res.status(404).json({ error: 'Tour not found' });
    res.status(200).json(tour);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const getToursByDestination = async (req, res) => {
  try {
    const { destinationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(destinationId)) {
      return res.status(400).json({ message: 'ID điểm đến không hợp lệ.' });
    }

    const tours = await Tour.find({ destinationIds: destinationId })
      .populate('destinationIds', 'name')
      .populate('transportCompanyId', 'name')
      .populate('scheduleId');

    if (tours.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy tour phù hợp.' });
    }

    res.json(tours);
  } catch (error) {
    console.error('Lỗi khi lọc tour:', error);
    res.status(500).json({ message: 'Lỗi server.' });
  }
};
export const getCitiesWithTours = async (req, res) => {
  try {
    // 1. Lấy tất cả các destinationIds từ Tour
    const destinationIds = await Tour.distinct('destinationIds');

    if (!destinationIds || destinationIds.length === 0) {
      return res.status(200).json([]); // Không có địa điểm nào
    }

    // 2. Lấy danh sách DiaDiemDuLich có trong các Tour
    const destinations = await DiaDiemDuLich.find({
      _id: { $in: destinationIds }
    });

    // 3. Lấy danh sách thanhPhoId duy nhất
    const thanhPhoIds = [...new Set(destinations.map(d => d.thanhPhoId?.toString()))];

    // 4. Truy vấn chỉ tên thành phố
    const cities = await ThanhPho.find({ _id: { $in: thanhPhoIds } })
      .select('tenThanhPho'); 

    // 5. Trả về danh sách tên thành phố dưới dạng mảng chuỗi
    const cityNames = cities.map(city => city.tenThanhPho);

    res.status(200).json(cityNames);
  } catch (error) {
    console.error('Lỗi khi lấy danh sách thành phố có tour:', error);
    res.status(500).json({ message: 'Lỗi server.' });
  }
};
export const getToursByCityName = async (req, res) => {
  try {
    const { cityName } = req.params;

    // Tìm các địa điểm thuộc thành phố này
    const diaDiems = await DiaDiemDuLich.find()
      .populate('thanhPhoId', 'tenThanhPho')
      .exec();

    const filteredDiaDiemIds = diaDiems
      .filter(d => d.thanhPhoId?.tenThanhPho === cityName)
      .map(d => d._id);

    if (filteredDiaDiemIds.length === 0) {
      return res.json([]);
    }

    // Lấy các tour có chứa destinationIds thuộc danh sách này
    const tours = await Tour.find({
      destinationIds: { $in: filteredDiaDiemIds },
       isLocked: false
    }).populate('destinationIds');

    res.json(tours);
  } catch (error) {
    console.error('❌ Lỗi khi lấy tour theo thành phố:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};

export const getRandomTours = async (req, res) => {
  try {
    const tours = await Tour.aggregate([
      { $match: { isLocked: false } }, 
      { $sample: { size: 3 } }         
    ]);

    res.status(200).json(tours);
  } catch (error) {
    console.error("Lỗi khi lấy tour ngẫu nhiên:", error);
    res.status(500).json({ message: "Lỗi server khi lấy tour ngẫu nhiên." });
  }
};

export const toggleTourLock = async (req, res) => {
  try {
    const { id } = req.params;
    const { isLocked } = req.body;

    const tour = await Tour.findById(id);
    if (!tour) {
      return res.status(404).json({ message: "Tour not found" });
    }

    tour.isLocked = isLocked;
    tour.status = isLocked ? "Cancelled" : "Available";
    await tour.save();

    res.json({
      message: `Tour has been ${isLocked ? "locked" : "unlocked"} successfully`,
      tour,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

