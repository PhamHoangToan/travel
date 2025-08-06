import Cabin from '../model/Cabin.js';
import DatVeCabin from '../model/DatVeCabin.js';
import jwt from "jsonwebtoken";
import { DuThuyen } from "../model/DuThuyen.js"; 
import LichTrinh from '../model/LichTrinh.js';
import path from 'path';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log("Full Authorization Header:", authHeader); // Log full header
  const token = authHeader && authHeader.split(' ')[1]; // Lấy phần sau "Bearer "

  if (!token) {
    console.log(" No token provided");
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
export const createCabin = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      capacity,
      status,
      yachtId,
      amenities,
      area,
      floor,
      isSmokingAllowed,
      isPetFriendly
    } = req.body;

    const newCabin = new Cabin({
      name,
      description,
      price: Number(price),
      capacity: Number(capacity),
      status,
      yachtId,
      amenities: JSON.parse(amenities), 
      area: Number(area),
      floor: Number(floor),
      isSmokingAllowed: isSmokingAllowed === "true",
      isPetFriendly: isPetFriendly === "true",
      images: req.files ? req.files.map(file => file.filename) : []
    });

    const savedCabin = await newCabin.save();
    res.status(201).json(savedCabin);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};
export const getAllCabins = async (req, res) => {
  try {
    const userId = req.userId; 
    const yachts = await DuThuyen.find({ chuDuThuyenId: userId }).select("_id");

    const yachtIds = yachts.map((y) => y._id); 
    const cabins = await Cabin.find({ yachtId: { $in: yachtIds } }).populate("yachtId");

    res.status(200).json(cabins);
  } catch (err) {
    console.error("Lỗi lấy cabin theo chủ du thuyền:", err);
    res.status(500).json({ error: err.message });
  }
};


export const getCabinById = async (req, res) => {
  try {
    const cabin = await Cabin.findById(req.params.id);
    if (!cabin) return res.status(404).json({ error: 'Cabin not found' });
    res.status(200).json(cabin);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const updateCabin = async (req, res) => {
  console.log("Data nhan từ frontend:", req.body);

  try {
    const {
      name,
      description,
      price,
      capacity,
      status,
      yachtId,
      amenities,
      area,
      floor,
      isSmokingAllowed,
      isPetFriendly,
    } = req.body;

    const updateData = {
      name,
      description,
      price: Number(price),
      capacity: Number(capacity),
      status,
      yachtId,
      amenities: amenities ? JSON.parse(amenities) : [],
      area: Number(area),
      floor: Number(floor),
      isSmokingAllowed: isSmokingAllowed === 'true',
      isPetFriendly: isPetFriendly === 'true',
    };

    // Xử lý ảnh nếu có
    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(file => file.filename); // giống createCabin
    }

    const updatedCabin = await Cabin.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!updatedCabin) {
      return res.status(404).json({ error: 'Cabin not found' });
    }

    res.status(200).json(updatedCabin);
  } catch (err) {
    console.error('Update error:', err);
    res.status(500).json({
      error: 'Update failed',
      details: err.message,
    });
  }
};

export const lockCabin = async (req, res) => {
  try {
    const updatedCabin = await Cabin.findByIdAndUpdate(
      req.params.id,
      { isLocked: true },
      { new: true }
    );

    if (!updatedCabin) {
      return res.status(404).json({ error: 'Cabin not found' });
    }

    res.status(200).json({ message: 'Cabin locked successfully', cabin: updatedCabin });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const uploadCabinImage = async (req, res) => {
  try {
    const cabin = await Cabin.findById(req.params.id);
    if (!cabin) return res.status(404).json({ error: 'Cabin not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    cabin.images.push(req.file.filename);
    await cabin.save();
    res.status(200).json({ message: 'Image uploaded', filename: req.file.filename, images: cabin.images });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const searchCabins = async (req, res) => {
  try {
    const { yachtId, status, amenities, minPrice, maxPrice, minCapacity, maxCapacity } = req.query;

    const filter = {};

    if (yachtId) filter.yachtId = yachtId;
    if (status) filter.status = status;
    if (amenities) filter.amenities = { $all: amenities.split(',') };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (minCapacity || maxCapacity) {
      filter.capacity = {};
      if (minCapacity) filter.capacity.$gte = Number(minCapacity);
      if (maxCapacity) filter.capacity.$lte = Number(maxCapacity);
    }

    const cabins = await Cabin.find(filter).populate('yachtId');
    res.status(200).json(cabins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const addReview = async (req, res) => {
  try {
    const { rating } = req.body;
    if (rating < 0 || rating > 5) return res.status(400).json({ error: 'Invalid rating' });

    const cabin = await Cabin.findById(req.params.id);
    if (!cabin) return res.status(404).json({ error: 'Cabin not found' });

    const totalRating = cabin.rating * cabin.numReviews;
    cabin.numReviews += 1;
    cabin.rating = (totalRating + rating) / cabin.numReviews;

    await cabin.save();
    res.status(200).json({ message: 'Rating added successfully', rating: cabin.rating });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Locked', 'Under Maintenance'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const cabin = await Cabin.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!cabin) return res.status(404).json({ error: 'Cabin not found' });

    res.status(200).json({ message: 'Status updated', cabin });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getCabinsByYacht = async (req, res) => {
  try {
    const cabins = await Cabin.find({ yachtId: req.params.yachtId });
    res.status(200).json(cabins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const getAvailableCabins = async (req, res) => {
  try {
    const { yachtId, scheduleId } = req.query;

    if (!yachtId || !scheduleId) {
      return res.status(400).json({ message: 'Thiếu yachtId hoặc scheduleId' });
    }

    // Tìm các cabin đã được đặt
    const bookedCabinIds = await DatVeCabin.find({
      scheduleId,
      status: { $ne: 'Cancelled' }
    }).distinct('cabinId');

    // Tìm các cabin chưa được đặt + không bị khóa
    const availableCabins = await Cabin.find({
      yachtId,
      _id: { $nin: bookedCabinIds },
      status: 'Active',
    });

    res.json(availableCabins);
  } catch (error) {
    console.error('Lỗi lấy cabin khả dụng:', error);
    res.status(500).json({ message: 'Lỗi máy chủ' });
  }
};


export const getCabinSchedule = async (req, res) => {
  try {
    const { cabinId } = req.params;

    // Bước 1: Tìm cabin để lấy yachtId
    const cabin = await Cabin.findById(cabinId);
    if (!cabin) {
      return res.status(404).json({ message: 'Không tìm thấy cabin' });
    }

    const yachtId = cabin.yachtId;

    // Bước 2: Tìm lịch trình gần nhất theo yachtId
    const today = new Date();
    const schedule = await LichTrinh.findOne({
      yachtId,
      status: 'Scheduled',
      startDate: { $gte: today },
    })
      .sort({ startDate: 1 }) // lấy sớm nhất
      .select('_id');

    if (!schedule) {
      return res.status(200).json({ scheduleId: '' });
    }

    res.status(200).json({ scheduleId: schedule._id.toString() });
  } catch (error) {
    console.error('Lỗi server:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};
