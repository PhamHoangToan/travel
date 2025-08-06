// Controller: donDatPhongController.js

import KhachHang from '../model/KhachHang.js';
import mongoose from 'mongoose';
import LoaiPhong from '../model/Loaiphong.js';
import Phong from '../model/Phong.js'; // Phòng cụ thể
import DonDatPhong from '../model/DonDatPhong.js';
import  {KhachSan}  from '../model/KhachSan.js';
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from 'uuid';
import cron from 'node-cron';
import sendEmail from "../utils/sendEmail.js";
import moment from 'moment';
// Lấy tất cả đơn đặt phòng
// export const getAllDonDatPhong1 = async (req, res) => {
//   try {
//     const donDatPhongs = await DonDatPhong.find()
//       .populate('userId', 'name email ')
//       .populate('hotelId', 'tenKS diaChi')
//       .populate('roomId', 'tenPhong soLuongPhong')
//       .populate('roomType', 'tenLp')
//       .sort({ createdAt: -1 });
      

//     if (!donDatPhongs || donDatPhongs.length === 0) {
//       return res.status(200).json({
//         message: 'Chưa có đơn đặt phòng nào.',
//         data: [],
//       });
//     }
//     console.log("🔥 First booking after populate:", donDatPhongs[0]);

//     const formattedData = donDatPhongs.map((don) => {
//       console.log('✅ Populated userId:', don.userId);
//       return {
//         _id: don._id,
//         user: {
//           id: don.userId?._id || null,
//           name: don.userId?.name || 'Không rõ',
//           email: don.userId?.email || 'Không rõ',
//         },
//         hotel: {
//           id: don.hotelId?._id || null,
//           tenKS: don.hotelId?.tenKS || 'Không rõ',
//           diaChi: don.hotelId?.diaChi || 'Không rõ',
//         },
//         room: {
//           id: don.roomId?._id || null,
//           tenPhong: don.roomId?.tenPhong || 'Không rõ',
//           soLuong: don.roomId?.soLuongPhong || 0,
//         },
//         roomType: {
//           id: don.roomType?._id || null,
//           tenLp: don.roomType?.tenLp || 'Không rõ',
//         },
//         startDate: don.startDate,
//         endDate: don.endDate,
//         totalPrice: don.totalPrice,
//         paymentMethod: don.paymentMethod,
//         status: don.status,
//         services:don.services,
//         chuthich:don.chuthich,
//         paymentStatus:don.paymentStatus,
//         paymentDeadline:don.paymentDeadline,
//         ghiChu: don.ghiChu || '',
//         ngayDuyet: don.ngayDuyet || null,
//         createdAt: don.createdAt,
//         updatedAt: don.updatedAt,
//       };
//     });
   
//     return res.status(200).json({
//       message: 'Lấy danh sách đơn đặt phòng thành công!',
//       data: formattedData,
//     });
//   } catch (error) {
//     console.error('Lỗi khi lấy danh sách đơn đặt phòng:', error);
//     return res.status(500).json({
//       message: 'Đã xảy ra lỗi khi lấy danh sách đơn đặt phòng.',
//       error: error.message,
//     });
//   }
// };

// Lấy đơn đặt phòng của người dùng đã đăng nhập
export const getUserBookings = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: No user found.' });
    }

    const bookings = await DonDatPhong.find({ userId })
      .populate('hotelId', 'tenKS diaChi hinhAnh')
      .populate('roomId', 'tenPhong gia')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({ message: 'Server error fetching bookings.' });
  }
};

// Thêm đơn đặt phòng (khách hàng đặt)
function generateDateRange(start, end) {
  const dates = [];
  let current = moment(start);
  const last = moment(end);
  while (current <= last) {
    dates.push(current.toDate());
    current.add(1, 'days');
  }
  return dates;
}

export const addDonDatPhong = async (req, res) => {
  console.log('Body received:', req.body);

  try {
    const {
      orderId,
      userId,
      hotelId,
      roomId,
      roomType,
      startDate,
      endDate,
      totalPrice,
      paymentMethod,
      paymentStatus,
      paymentDeadline,
      services,
      chuthich,
    } = req.body;

    console.log("Received chuthich:", chuthich);

    // Tìm loại phòng
    let loaiPhongDoc = null;
    if (mongoose.Types.ObjectId.isValid(roomType)) {
      loaiPhongDoc = await LoaiPhong.findById(roomType);
    }
    if (!loaiPhongDoc) {
      loaiPhongDoc = await LoaiPhong.findOne({
        $or: [{ tenLp: roomType }, { idLp: roomType }]
      });
    }
    if (!loaiPhongDoc) {
      return res.status(404).json({ message: "Không tìm thấy loại phòng" });
    }

    // Kiểm tra phòng còn trống
    const requestedDates = generateDateRange(startDate, endDate);
    const phong = await Phong.findById(roomId);
    if (!phong) {
      return res.status(404).json({ message: "Không tìm thấy phòng" });
    }

    const isAvailable = requestedDates.every(
      (date) => !phong.bookedDates.some(d => moment(d).isSame(date, 'day'))
    );

    if (!isAvailable) {
      return res.status(400).json({ message: "Phòng không còn trống trong thời gian này" });
    }

    // Tạo đơn đặt phòng mới
    const newBooking = new DonDatPhong({
      IdDdp: uuidv4(),
      orderId,
      userId,
      hotelId,
      roomId,
      roomType: loaiPhongDoc._id,
      startDate,
      endDate,
      totalPrice,
      paymentMethod,
      paymentStatus,
      paymentDeadline,
      services,
      chuthich,
      status: "pending"
    });

    await newBooking.save();

    // Cập nhật các ngày đã đặt vào phòng
    await Phong.findByIdAndUpdate(roomId, {
      $addToSet: { bookedDates: { $each: requestedDates } }
    });

    return res.status(201).json({ message: "Đặt phòng thành công", booking: newBooking });

  } catch (error) {
    console.error("Lỗi khi đặt phòng:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
};


export const approveDonDatPhong = async (req, res) => {
  try {
    const { id } = req.params;
    const { ghiChu } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'ID không hợp lệ!' });
    }

    let don = await DonDatPhong.findById(id).populate("userId");
    if (!don) {
      return res.status(404).json({ message: "Không tìm thấy đơn đặt phòng" });
    }

    if (don.roomType && typeof don.roomType === "string") {
      let loaiPhong = await LoaiPhong.findOne({ tenLp: don.roomType }) || await LoaiPhong.findOne({ idLp: don.roomType });
      if (!loaiPhong) {
        return res.status(404).json({ message: "Không tìm thấy loại phòng" });
      }
      don.roomType = loaiPhong._id;
    }

    const updated = await DonDatPhong.findByIdAndUpdate(
      id,
      {
        status: "approved",
        ngayDuyet: new Date(),
        ghiChu,
        roomType: don.roomType
      },
      { new: true }
    );

    if (!mongoose.Types.ObjectId.isValid(updated.roomId)) {
      return res.status(400).json({ message: 'Room ID không hợp lệ!' });
    }

    const room = await Phong.findById(updated.roomId);
    if (!room) {
      return res.status(404).json({ message: "Không tìm thấy phòng" });
    }

    const bookingStart = new Date(updated.startDate);
    const bookingEnd = new Date(updated.endDate);
    const datesToLock = [];
    for (let d = new Date(bookingStart); d <= bookingEnd; d.setDate(d.getDate() + 1)) {
      datesToLock.push(new Date(d).toDateString());
    }

    room.availableDates = (room.availableDates || []).filter(date =>
      date && !datesToLock.includes(new Date(date).toDateString())
    );
    await room.save();

    // ✅ Gửi socket thông báo realtime
   const io = req.app.get("io");
if (don.userId && don.userId._id) {
  console.log("📤 Gửi socket đến user:", don.userId._id.toString());

  io.to(don.userId._id.toString()).emit("booking_approved", {
    type: "phòng",
    title: "Đơn đặt phòng được duyệt",
    message: `Mã đơn ${updated._id} đã được duyệt.`,
    bookingId: updated._id,
  });

  console.log("✅ Đã gửi socket booking_approved");
} else {
  console.log("⚠️ Không tìm thấy userId để gửi socket");
}


    // ✅ Gửi email
    if (don.userId && don.userId.email) {
      const htmlContent = `
        <h3>Thông báo duyệt đơn đặt phòng</h3>
        <p>Xin chào ${don.userId.name || "Quý khách"},</p>
        <p>Đơn đặt phòng của bạn đã được duyệt thành công!</p>
        <p>Thông tin đơn:</p>
        <ul>
          <li>Mã đơn: ${updated._id}</li>
          <li>Ngày nhận phòng: ${new Date(updated.startDate).toLocaleDateString()}</li>
          <li>Ngày trả phòng: ${new Date(updated.endDate).toLocaleDateString()}</li>
          <li>Ghi chú: ${ghiChu || "Không có"}</li>
        </ul>
        <p>Trân trọng,<br/>Admin Travel</p>
      `;
      await sendEmail(don.userId.email, "Xác nhận duyệt đơn đặt phòng", htmlContent);
    }

    res.json({
      message: "Đơn đặt phòng đã duyệt, phòng đã được khóa ngày và đã gửi email + socket cho khách hàng!",
      data: updated
    });
  } catch (error) {
    console.error("Error approveDonDatPhong:", error);
    res.status(500).json({ message: error.message });
  }
};


// Admin từ chối đơn đặt phòng
export const rejectDonDatPhong = async (req, res) => {
  try {
    const { id } = req.params;
    const { ghiChu } = req.body;

    if (!ghiChu || ghiChu.trim() === "") {
      return res.status(400).json({ message: "Vui lòng nhập nguyên nhân từ chối!" });
    }

    const don = await DonDatPhong.findById(id).populate("userId");
    if (!don) {
      return res.status(404).json({ message: "Không tìm thấy đơn đặt phòng" });
    }

    don.status = "rejected";
    don.ngayDuyet = new Date();
    don.ghiChu = ghiChu;
    don.isRefunded = false;
    await don.save();

    // ✅ Gửi socket thông báo realtime khi từ chối
    const io = req.app.get("io");
    if (don.userId && don.userId._id) {
      console.log("📤 Gửi socket từ chối đến user:", don.userId._id.toString());

      io.to(don.userId._id.toString()).emit("booking_rejected", {
        type: "phòng",
        title: "Đơn đặt phòng bị từ chối",
        message: `Mã đơn ${don._id} đã bị từ chối. Lý do: ${ghiChu}`,
        bookingId: don._id,
        status: "rejected",
      });

      console.log("✅ Đã gửi socket booking_rejected");
    } else {
      console.log("⚠️ Không tìm thấy userId để gửi socket từ chối");
    }

    // ✅ Gửi email từ chối
    if (don.userId && don.userId.email) {
      const htmlContent = `
        <h3>Thông báo từ chối đơn đặt phòng</h3>
        <p>Xin chào ${don.userId.name || "Quý khách"},</p>
        <p>Chúng tôi rất tiếc phải thông báo rằng đơn đặt phòng của bạn đã bị từ chối.</p>
        <p><strong>Nguyên nhân từ chối:</strong> ${ghiChu}</p>
        <p>Thông tin đơn:</p>
        <ul>
          <li>Mã đơn: ${don._id}</li>
          <li>Ngày nhận phòng: ${new Date(don.startDate).toLocaleDateString()}</li>
          <li>Ngày trả phòng: ${new Date(don.endDate).toLocaleDateString()}</li>
        </ul>
        <p>Chúng tôi sẽ tiến hành hoàn tiền trong thời gian sớm nhất.</p>
        <p>Trân trọng,<br/>Admin Travel</p>
      `;
      await sendEmail(don.userId.email, "Thông báo từ chối đơn đặt phòng", htmlContent);
    }

    res.json({
      message: "Đơn đặt phòng đã bị từ chối và đã gửi socket + email cho khách hàng!",
      data: don,
    });
  } catch (error) {
    console.error("Error rejectDonDatPhong:", error);
    res.status(500).json({ message: error.message });
  }
};

// Xóa đơn đặt phòng
export const deleteDonDatPhong = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await DonDatPhong.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Không tìm thấy đơn đặt phòng" });
    }

    res.json({ message: "Đã xóa đơn đặt phòng thành công!" });
  } catch (error) {
    console.error("Error deleteDonDatPhong:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getAllBookingsByChuKhachSan = async (req, res) => {
  const { chuKhachSanId } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(chuKhachSanId)) {
      return res.status(400).json({ message: 'Invalid ChuKhachSan ID' });
    }

    // Bước 1: Lấy tất cả khách sạn của chủ khách sạn
    const khachSanList = await KhachSan.find({ chuKhachSanId }).select('_id');

    const hotelIds = khachSanList.map(k => k._id);

    if (hotelIds.length === 0) {
      return res.status(200).json([]); // Không có khách sạn nào thì return mảng rỗng
    }

    // Bước 2: Lấy tất cả đơn đặt phòng có hotelId nằm trong danh sách trên
    const bookings = await DonDatPhong.find({ hotelId: { $in: hotelIds } })
      .populate('userId', 'name email')         // populate thông tin người dùng
      .populate('roomId', 'tenPhong')            // populate phòng
      .populate('roomType', 'TenLp')             // populate loại phòng
      .populate('hotelId', 'tenKS diaChi');      // populate khách sạn

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const startRejectUnpaidBookingsJob = () => {
  cron.schedule('*/5 * * * *', async () => {
    try {
      const now = new Date();

      const expiredBookings = await DonDatPhong.find({
        paymentStatus: 'unpaid',
        paymentDeadline: { $lt: now },
        status: 'pending',
      });

      if (expiredBookings.length === 0) return;

      for (const booking of expiredBookings) {
        booking.status = 'rejected';
        booking.paymentStatus = 'expired';
        booking.ghiChu = 'Tự động từ chối do quá hạn thanh toán';
        await booking.save();
        console.log(`Đã từ chối đơn ${booking.IdDdp} do quá hạn.`);
      }
    } catch (error) {
      console.error('Lỗi khi xử lý đơn quá hạn:', error);
    }
  });

  console.log('Cron job từ chối đơn quá hạn thanh toán đã được khởi động (mỗi 5 phút).');
};

export const getAllDonDatPhong = async (req, res) => {
  try {
    const idChuKhachSan = req.user.id; // lấy từ token

    // 1. Tìm khách sạn do chủ khách sạn này sở hữu
    const khachSans = await KhachSan.find({ idChuKhachSan });
    const khachSanIds = khachSans.map(ks => ks._id);

    if (khachSanIds.length === 0) {
      return res.status(200).json({ message: "Không có khách sạn nào", data: [] });
    }

    // 2. Tìm tất cả các phòng thuộc những khách sạn này
    const phongs = await Phong.find({ idks: { $in: khachSanIds } });
    const phongIds = phongs.map(p => p._id);

    if (phongIds.length === 0) {
      return res.status(200).json({ message: "Không có phòng nào", data: [] });
    }

    // 3. Tìm đơn đặt phòng có roomId nằm trong danh sách trên
    const donDatPhongs = await DonDatPhong.find({ roomId: { $in: phongIds } })
      .populate('userId', 'name email')
      .populate('hotelId', 'tenKS diaChi')
      .populate('roomId', 'tenPhong soLuongPhong')
      .populate('roomType', 'tenLp')
      .sort({ createdAt: -1 });

    const formattedData = donDatPhongs.map((don) => ({
      _id: don._id,
      user: {
        id: don.userId?._id || null,
        name: don.userId?.name || 'Không rõ',
        email: don.userId?.email || 'Không rõ',
      },
      hotel: {
        id: don.hotelId?._id || null,
        tenKS: don.hotelId?.tenKS || 'Không rõ',
        diaChi: don.hotelId?.diaChi || 'Không rõ',
      },
      room: {
        id: don.roomId?._id || null,
        tenPhong: don.roomId?.tenPhong || 'Không rõ',
        soLuong: don.roomId?.soLuongPhong || 0,
      },
      roomType: {
        id: don.roomType?._id || null,
        tenLp: don.roomType?.tenLp || 'Không rõ',
      },
      startDate: don.startDate,
      endDate: don.endDate,
      totalPrice: don.totalPrice,
      status: don.status,
      services: don.services,
      chuthich: don.chuthich,
      createdAt: don.createdAt,
      updatedAt: don.updatedAt,
      paymentStatus: don.paymentStatus,
    }));

    return res.status(200).json({ message: 'Thành công', data: formattedData });
  } catch (error) {
    console.error('Lỗi:', error);
    return res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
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

export const getRoomBookingStats = async (req, res) => {
  try {
    const hotelOwnerId = req.userId;

    const khachSans = await KhachSan.find({ idChuKhachSan: hotelOwnerId });
    const khachSanIds = khachSans.map((ks) => ks._id);

    if (!khachSanIds.length) {
      return res.status(200).json({
        daily: [],
        byRoom: [],
        payment: [],
        status: [],
        total: 0,
        pending: 0,
        confirmed: 0,
        cancelled: 0,
        completed: 0,
      });
    }

    const phongs = await Phong.find({ idks: { $in: khachSanIds } });
    const roomIds = phongs.map((p) => p._id);

    if (!roomIds.length) {
      return res.status(200).json({
        daily: [],
        byRoom: [],
        payment: [],
        status: [],
        total: 0,
        pending: 0,
        confirmed: 0,
        cancelled: 0,
        completed: 0,
      });
    }

    const approvedFilter = {
      roomId: { $in: roomIds },
      status: "approved",
    };

    const allFilter = { roomId: { $in: roomIds } };

    // === Daily Stats ===
    const dailyStats = await DonDatPhong.aggregate([
      { $match: approvedFilter },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      { $sort: { "_id": 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          total: 1,
        },
      },
    ]);

    // === By Room ===
    const byRoom = await DonDatPhong.aggregate([
      { $match: approvedFilter },
      {
        $lookup: {
          from: "phongs",
          localField: "roomId",
          foreignField: "_id",
          as: "room",
        },
      },
      { $unwind: "$room" },
      {
        $group: {
          _id: "$room.tenPhong",
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          roomName: "$_id",
          total: 1,
        },
      },
    ]);

    // === Payment Stats ===
    const paymentStats = await DonDatPhong.aggregate([
      { $match: approvedFilter },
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

    // === Status Stats ===
    const statusStats = await DonDatPhong.aggregate([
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

    // === Mapping lại cho frontend ===
    const statusMap = {
      pending: 0,
      approved: 0,
      rejected: 0,
    };

    statusStats.forEach((s) => {
      const key = s.status?.toLowerCase();
      if (statusMap.hasOwnProperty(key)) {
        statusMap[key] = s.total;
      }
    });

    const total = statusMap.pending + statusMap.approved + statusMap.rejected;

    const overview = {
      total,
      pending: statusMap.pending,
      confirmed: statusMap.approved,  // approved -> confirmed
      cancelled: statusMap.rejected,  // rejected -> cancelled
      completed: 0, // Nếu sau này có trạng thái "completed" thì xử lý thêm
    };
    return res.status(200).json({
      daily: dailyStats,
      byRoom,
      payment: paymentStats,
      status: statusStats,
      ...overview,
    });
  } catch (err) {
    console.error("Lỗi khi lấy thống kê đặt phòng:", err);
    res.status(500).json({ message: "Lỗi máy chủ khi lấy thống kê đặt phòng." });
  }
};



export const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await DonDatPhong.findOne({ IdDdp: bookingId });

    if (!booking) {
      return res.status(404).json({ message: "Đơn không tồn tại" });
    }

    // Nếu đã duyệt thì không cho hủy
    if (booking.status !== "pending") {
      return res.status(400).json({ message: "Đơn đã được duyệt hoặc từ chối, không thể hủy" });
    }

    // Nếu quá 5 phút từ khi tạo
    const minutesSinceCreated = (Date.now() - new Date(booking.createdAt)) / 1000 / 60;
    if (minutesSinceCreated > 5) {
      return res.status(400).json({ message: "Quá thời gian cho phép hủy đơn (5 phút)" });
    }

    // Xoá đơn (hoặc cập nhật trạng thái tuỳ yêu cầu)
    await DonDatPhong.deleteOne({ IdDdp: bookingId });

    return res.status(200).json({ message: "Đã hủy đơn thành công" });
  } catch (err) {
    console.error("Cancel booking error:", err);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  }
};


export const refundDonDatPhong = async (req, res) => {
  try {
    const { id } = req.params;

    // Kiểm tra ID hợp lệ
    if (!id || id.length !== 24) {
      return res.status(400).json({ message: "ID không hợp lệ." });
    }

    const don = await DonDatPhong.findById(id);
    if (!don) {
      return res.status(404).json({ message: "Không tìm thấy đơn đặt phòng." });
    }

    if (don.isRefunded) {
      return res.status(400).json({ message: "Đơn này đã được hoàn tiền trước đó." });
    }

    // Cập nhật trạng thái hoàn tiền
    don.isRefunded = true;
    await don.save();

    return res.status(200).json({ message: "Hoàn tiền thành công." });
  } catch (err) {
    console.error("Lỗi khi hoàn tiền:", err);
    return res.status(500).json({ message: "Lỗi server khi hoàn tiền." });
  }
};
