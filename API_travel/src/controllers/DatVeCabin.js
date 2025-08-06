import DatVeCabin from "../model/DatVeCabin";
import Cabin from "../model/Cabin";

import KhuyenMai from "../model/khuyenMai";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import sendEmail from "../utils/sendEmail.js";
import { DuThuyen } from "../model/DuThuyen.js";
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
    req.userId = user.userId;
    next();
  });
};

export const getUserCabinBookings = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: No user found.' });
    }

    const bookings = await DatVeCabin.find({ userId })
      .populate('cabinId', ' name capacity images')       // Populate cabin thông tin cơ bản
      .populate('scheduleId', 'startDate endDate departurePort destinationPort')      // Populate lịch trình
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    console.error('Error fetching cabin bookings:', error);
    res.status(500).json({ message: 'Server error fetching cabin bookings.' });
  }
};

export const createBooking = async (req, res) => {
  try {
    console.log("Received booking request:", req.body);

    const {
      cabinId,
      scheduleId,
      userId,
      numberOfGuests,
      totalPrice,
      originalPrice,
      discountPercentage,
      specialRequest,
      promoCode,
      paymentMethod,
    } = req.body;

    // Kiểm tra thiếu trường
    const missingFields = [];
    if (!cabinId) missingFields.push("cabinId");
    if (!scheduleId) missingFields.push("scheduleId");
    if (!userId) missingFields.push("userId");
    if (!numberOfGuests) missingFields.push("numberOfGuests");
    if (totalPrice === undefined) missingFields.push("totalPrice");
    if (originalPrice === undefined) missingFields.push("originalPrice");
    if (discountPercentage === undefined) missingFields.push("discountPercentage");

    if (missingFields.length > 0) {
      return res.status(400).json({
        error: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    // Kiểm tra phương thức thanh toán
    const allowedPaymentMethods = ["Tiền mặt", "Chuyển khoản ngân hàng", "MoMo", "VNPay"];
    if (paymentMethod && !allowedPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        error: `Invalid paymentMethod. Must be one of: ${allowedPaymentMethods.join(", ")}`,
      });
    }

    // Kiểm tra người dùng
    const KhachHang = mongoose.model("KhachHang");
    const khachHang = await KhachHang.findById(userId);
    if (!khachHang) {
      return res.status(404).json({ error: "KhachHang not found" });
    }

    // Kiểm tra cabin
    const Cabin = mongoose.model("Cabin");
    const cabin = await Cabin.findById(cabinId);
    if (!cabin) {
      return res.status(404).json({ error: "Cabin not found" });
    }

    if (cabin.status !== "Active") {
      return res.status(400).json({ error: "Cabin is not available" });
    }

    if (numberOfGuests > cabin.capacity) {
      return res.status(400).json({
        error: `Number of guests (${numberOfGuests}) exceeds cabin capacity (${cabin.capacity})`,
      });
    }

    // Kiểm tra mã khuyến mãi nếu có
    let promoDiscount = 0;
    if (promoCode) {
      const KhuyenMai = mongoose.model("KhuyenMai");
      const promo = await KhuyenMai.findOne({ tenKhuyenMai: promoCode });

      if (!promo) {
        return res.status(400).json({ error: `Invalid promo code: ${promoCode}` });
      }

      if (new Date(promo.ngayKetThuc) < new Date()) {
        return res.status(400).json({ error: `Promo code ${promoCode} has expired` });
      }

      promoDiscount = promo.phanTramGiam ? promo.phanTramGiam / 100 : 0;
      console.log(`Applied promo code: ${promoCode}, discount: ${promoDiscount * 100}%`);
    }

    // Kiểm tra discountPercentage hợp lệ
    if (discountPercentage < 0 || discountPercentage > 1) {
      return res.status(400).json({
        error: `Invalid discountPercentage: ${discountPercentage}. Must be between 0 and 1.`,
      });
    }

    // Nếu có promoCode, đảm bảo khớp % giảm
    if (promoCode && Math.abs(discountPercentage - promoDiscount) > 0.0001) {
      return res.status(400).json({
        error: `Discount percentage (${(discountPercentage * 100).toFixed(2)}%) does not match promo discount (${(promoDiscount * 100).toFixed(2)}%)`,
      });
    }

    // Nếu có discount nhưng không phải từ mã KM cũng không sao (KM hệ thống)
    const expectedOriginal = cabin.price * numberOfGuests;
    if (Math.abs(originalPrice - expectedOriginal) > 0.01) {
      return res.status(400).json({
        error: `Original price (${originalPrice}) does not match expected (${expectedOriginal}). Cabin price: ${cabin.price}, Guests: ${numberOfGuests}`,
      });
    }

    const expectedTotal = originalPrice * (1 - discountPercentage);
    if (Math.abs(totalPrice - expectedTotal) > 0.01) {
      return res.status(400).json({
        error: `Total price (${totalPrice}) does not match expected (${expectedTotal}) after applying ${(discountPercentage * 100).toFixed(2)}% discount`,
      });
    }

    // Tạo đơn đặt
    const newBooking = new DatVeCabin({
      cabinId,
      scheduleId,
      userId,
      numberOfGuests,
      originalPrice,
      totalPrice,
      discountPercentage,
      specialRequest,
      promoCode,
      paymentMethod,
      status: "Pending",
      paymentStatus: "Unpaid",
    });

    const saved = await newBooking.save();
    console.log(`Booking created: ${saved._id}`);
    return res.status(201).json(saved);
  } catch (err) {
    console.error("Error creating booking:", err);
    return res.status(400).json({ error: err.message });
  }
};


export const getAllBookings = async (req, res) => {
  try {
    const chuDuThuyenId = req.userId; // 👤 Lấy ID của chủ du thuyền từ token

    // B1: Tìm tất cả du thuyền thuộc chủ này
    const yachts = await DuThuyen.find({ chuDuThuyenId }).select("_id");

    const yachtIds = yachts.map((y) => y._id);

    // B2: Tìm tất cả cabin thuộc các du thuyền đó
    const cabins = await Cabin.find({ yachtId: { $in: yachtIds } }).select(
      "_id"
    );

    const cabinIds = cabins.map((c) => c._id);

    // B3: Tìm các vé đặt cabin có cabinId thuộc danh sách cabinIds
    const bookings = await DatVeCabin.find({ cabinId: { $in: cabinIds } })
      .populate("userId", "name email phone")
      .populate({
        path: "cabinId",
        populate: {
          path: "yachtId",
          model: "DuThuyen",
          select: "tenDuThuyen chuDuThuyenId",
        },
      })
      .populate("scheduleId");

    res.status(200).json(bookings);
  } catch (err) {
    console.error("Lỗi khi lấy danh sách vé theo chủ du thuyền:", err);
    res.status(500).json({ error: err.message });
  }
};

export const getBookingById = async (req, res) => {
  try {
    const booking = await DatVeCabin.findById(req.params.id)
      .populate("userId", "name email phone") // Populate user details
      .populate("cabinId")
      .populate("scheduleId");
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    res.status(200).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateBooking = async (req, res) => {
  try {
    const updatedBooking = await DatVeCabin.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!updatedBooking)
      return res.status(404).json({ error: "Booking not found" });
    res.status(200).json(updatedBooking);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteBooking = async (req, res) => {
  try {
    const deletedBooking = await DatVeCabin.findByIdAndDelete(req.params.id);
    if (!deletedBooking)
      return res.status(404).json({ error: "Booking not found" });
    res.status(200).json({ message: "Booking deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getBookingsByUser = async (req, res) => {
  try {
    const bookings = await DatVeCabin.find({ userId: req.params.userId })
      .populate("cabinId")
      .populate("scheduleId");
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    if (!["Unpaid", "Paid", "Refunded"].includes(paymentStatus)) {
      return res.status(400).json({ error: "Invalid payment status" });
    }
    const updatedBooking = await DatVeCabin.findByIdAndUpdate(
      req.params.id,
      { paymentStatus },
      { new: true }
    );
    if (!updatedBooking)
      return res.status(404).json({ error: "Booking not found" });
    res.status(200).json(updatedBooking);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
// Lấy danh sách đặt vé theo trạng thái (Pending, Confirmed, Cancelled, Completed)
export const getBookings = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    // Xử lý filter status
    if (
      status &&
      status !== "all" &&
      ["Pending", "Confirmed", "Cancelled", "Completed"].includes(status)
    ) {
      query.status = status;
    }

    // Xử lý tìm kiếm
    if (search) {
      query.$or = [
        { "userId.name": { $regex: search, $options: "i" } },
        { "cabinId.name": { $regex: search, $options: "i" } },
      ];
    }

    const bookings = await DatVeCabin.find(query)
      .populate("userId", "name email")
      .populate("cabinId", "name")
      .populate("scheduleId", "startDate endDate");

    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// Cập nhật trạng thái đặt vé (status: Pending, Confirmed, Cancelled, Completed)
export const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Pending", "Confirmed", "Cancelled", "Completed"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const booking = await DatVeCabin.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    res.status(200).json({ message: "Booking status updated", booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Tìm kiếm đặt vé theo từ khóa (có thể tìm theo tên khách, email, phone)
export const searchBookings = async (req, res) => {
  try {
    const { keyword } = req.query;
    const regex = new RegExp(keyword, "i"); // không phân biệt hoa thường
    const bookings = await DatVeCabin.find({
      userId: {
        $in: await mongoose
          .model("KhachHang")
          .find({
            $or: [{ name: regex }, { email: regex }, { phone: regex }],
          })
          .distinct("_id"),
      },
    })
      .populate("userId", "name email phone")
      .populate("cabinId", "title price")
      .populate("scheduleId", "title startDate endDate");

    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Lấy danh sách đặt vé đã hoàn thành của 1 khách hàng (Completed + Paid)
export const getCompletedBookingsByUser = async (req, res) => {
  try {
    const bookings = await DatVeCabin.find({
      userId: req.params.userId,
      status: "Completed",
      paymentStatus: "Paid",
    })
      .populate("cabinId", "title price")
      .populate("scheduleId", "title startDate endDate");
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Hủy đặt vé (chỉ cho phép khi trạng thái là Pending hoặc Confirmed)
export const cancelBooking = async (req, res) => {
  try {
    const booking = await DatVeCabin.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (!["Pending", "Confirmed"].includes(booking.status)) {
      return res
        .status(400)
        .json({ error: "Only Pending or Confirmed bookings can be cancelled" });
    }
    booking.status = "Cancelled";
    await booking.save();
    res
      .status(200)
      .json({ message: "Booking cancelled successfully", booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const approveBooking = async (req, res) => {
  try {
    const booking = await DatVeCabin.findById(req.params.id).populate("userId");
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.status !== "Pending") return res.status(400).json({ error: "Chỉ xử lý đơn đang chờ" });

    booking.status = "Confirmed";
    await booking.save();

    const customer = booking.userId;

    // Gửi email
    if (customer?.email) {
      const subject = "Xác nhận đơn đặt cabin";
      const html = `
        <p>Chào ${customer.name || "quý khách"},</p>
        <p>Đơn đặt cabin của bạn đã được <strong>xác nhận</strong>.</p>
        <p><strong>Mã đơn:</strong> ${booking._id}</p>
        <p><strong>Ngày đặt:</strong> ${new Date(booking.bookingDate).toLocaleDateString()}</p>
        <p><strong>Giá:</strong> ${booking.totalPrice.toLocaleString()} VND</p>
      `;
      await sendEmail(customer.email, subject, html);
    }

    // 🔴 Gửi thông báo qua socket
    const io = req.app.get("io");
    io.to(customer._id.toString()).emit("booking_approved", {
       title: "Đơn đặt cabin được duyệt",
      type: "bookingApproved",
      message: "Đơn đặt cabin của bạn đã được xác nhận.",
      bookingId: booking._id,
      status: booking.status,
    });

    res.status(200).json({ message: "Booking approved", booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const rejectBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason?.trim()) {
      return res.status(400).json({ error: "Lý do từ chối là bắt buộc." });
    }

    const booking = await DatVeCabin.findById(id).populate("userId");
    if (!booking) return res.status(404).json({ error: "Không tìm thấy đơn đặt cabin." });
    if (booking.status !== "Pending") return res.status(400).json({ error: "Chỉ xử lý đơn đang chờ." });

    booking.status = "Cancelled";
    booking.rejectionReason = reason;
    await booking.save();

    const customer = booking.userId;

    if (customer?.email) {
      const subject = "Đơn đặt cabin bị từ chối";
      const html = `
        <p>Xin chào ${customer.name || "quý khách"},</p>
        <p>Đơn đặt cabin của bạn đã bị từ chối.</p>
        <p><strong>Lý do:</strong> ${reason}</p>
      `;
      await sendEmail(customer.email, subject, html);
    }

    // 🔴 Gửi thông báo qua socket
    const io = req.app.get("io");
    io.to(customer._id.toString()).emit("booking_rejected", {
      title: "Đơn đặt cabin bị từ chối",
      type: "bookingRejected",
      message: "Đơn đặt cabin của bạn đã bị từ chối.",
      reason,
      bookingId: booking._id,
      status: booking.status,
    });

    res.status(200).json({ message: "Đã từ chối đơn và gửi email", booking });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const getCabinBookingStats = async (req, res) => {
  try {
    const ownerId = req.userId;
    console.log("👤 Chủ du thuyền ID:", ownerId);

    const duThuyens = await DuThuyen.find({ chuDuThuyenId: ownerId });
    const duThuyenIds = duThuyens.map(dt => dt._id);
    console.log("Du thuyền tìm thấy:", duThuyenIds);

    if (!duThuyenIds.length) {
      console.log("Không có du thuyền nào");
      return res.status(200).json(createEmptyStats());
    }

    const cabins = await Cabin.find({ yachtId: { $in: duThuyenIds } });
    const cabinIds = cabins.map(c => c._id);
    console.log("Cabin tìm thấy:", cabinIds);

    if (!cabinIds.length) {
      console.log("Không có cabin nào");
      return res.status(200).json(createEmptyStats());
    }

    const confirmedFilter = {
      cabinId: { $in: cabinIds },
      status: "Confirmed",
    };

    const allFilter = { cabinId: { $in: cabinIds } };

    // === 1. Thống kê theo ngày
    const dailyStats = await DatVeCabin.aggregate([
      { $match: confirmedFilter },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          total: 1,
        },
      },
    ]);
    console.log("Thống kê theo ngày:", dailyStats);

    // === 2. Thống kê theo cabin
    const byCabin = await DatVeCabin.aggregate([
      { $match: confirmedFilter },
      {
        $lookup: {
          from: "cabins",
          localField: "cabinId",
          foreignField: "_id",
          as: "cabin",
        },
      },
      { $unwind: "$cabin" },
      {
        $group: {
          _id: "$cabin.name",
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          cabinName: "$_id",
          total: 1,
        },
      },
    ]);
    console.log("Thống kê theo cabin:", byCabin);

    // === 3. Doanh thu theo phương thức thanh toán
    const paymentStats = await DatVeCabin.aggregate([
      { $match: confirmedFilter },
      {
        $group: {
          _id: "$paymentMethod",
          total: { $sum: "$totalPrice" },
        },
      },
      {
        $project: {
          _id: 0,
          method: "$_id",
          total: 1,
        },
      },
    ]);
    console.log("Thống kê theo phương thức thanh toán:", paymentStats);

    // === 4. Thống kê theo trạng thái
    const statusStats = await DatVeCabin.aggregate([
      { $match: allFilter },
      {
        $group: {
          _id: "$status",
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          total: 1,
        },
      },
    ]);
    console.log("Thống kê trạng thái:", statusStats);

    const statusMap = {
      pending: 0,
      confirmed: 0,
      cancelled: 0,
      completed: 0,
    };

    statusStats.forEach((s) => {
      const key = s.status?.toLowerCase();
      if (statusMap.hasOwnProperty(key)) {
        statusMap[key] = s.total;
      }
    });

    const total =
      statusMap.pending +
      statusMap.confirmed +
      statusMap.cancelled +
      statusMap.completed;

    const overview = {
      total,
      pending: statusMap.pending,
      confirmed: statusMap.confirmed,
      cancelled: statusMap.cancelled,
      completed: statusMap.completed,
    };

    console.log("Tổng quan:", overview);

    return res.status(200).json({
      daily: dailyStats,
      byCabin,
      payment: paymentStats,
      status: statusStats,
      ...overview,
    });
  } catch (err) {
    console.error("Lỗi khi lấy thống kê đặt vé cabin:", err);
    res.status(500).json({ message: "Lỗi máy chủ khi lấy thống kê đặt vé cabin." });
  }
};

function createEmptyStats() {
  return {
    daily: [],
    byCabin: [],
    payment: [],
    status: [],
    total: 0,
    pending: 0,
    confirmed: 0,
    cancelled: 0,
    completed: 0,
  };
}




export const cancelCabinBooking = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await DatVeCabin.findById(id);

    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy đơn cabin." });
    }

    if (booking.userId.toString() !== req.userId) {
      return res.status(403).json({ message: "Bạn không có quyền huỷ đơn này." });
    }

    if (booking.status !== 'Pending') {
      return res.status(400).json({ message: "Đơn đã được xử lý, không thể huỷ." });
    }

    const diffMinutes = (Date.now() - new Date(booking.bookingDate).getTime()) / 1000 / 60;
    if (diffMinutes > 5) {
      return res.status(400).json({ message: "Đã quá 5 phút, không thể huỷ." });
    }

    // Xoá cứng
    await DatVeCabin.findByIdAndDelete(id);

    return res.status(200).json({ message: "Huỷ đặt cabin thành công." });
  } catch (err) {
    console.error("❌ Lỗi khi huỷ cabin:", err);
    return res.status(500).json({ message: "Lỗi server." });
  }
};
export const getAllBookingsByChuDuThuyen = async (req, res) => {
  const { chuDuThuyenId } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(chuDuThuyenId)) {
      return res.status(400).json({ message: 'Invalid ChuDuThuyen ID' });
    }

    // Bước 1: Lấy tất cả du thuyền của chủ du thuyền
    const duThuyenList = await DuThuyen.find({ chuDuThuyenId }).select('_id');
    const duThuyenIds = duThuyenList.map(d => d._id);

    if (duThuyenIds.length === 0) {
      return res.status(200).json([]);
    }

    // Bước 2: Lấy tất cả cabin thuộc các du thuyền trên
    const cabins = await Cabin.find({ yachtId: { $in: duThuyenIds } }).select('_id');

    const cabinIds = cabins.map(c => c._id);

    if (cabinIds.length === 0) {
      return res.status(200).json([]);
    }

    // Bước 3: Lấy tất cả đơn đặt cabin có cabinId trong danh sách trên
    const bookings = await DatVeCabin.find({ cabinId: { $in: cabinIds } })
      .populate('userId', 'name email')            // khách hàng
      .populate('cabinId', 'name')             // cabin
      .populate('scheduleId')                      // lịch trình (có thể thêm select cụ thể)
      .populate({
  path: 'cabinId',
  populate: {
    path: 'yachtId',
    select: 'tenDuThuyen diaChi',
  }
})

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};