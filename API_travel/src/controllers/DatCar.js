import DatCar from '../model/DatCar';
import Car from '../model/Car';
import KhuyenMai from '../model/khuyenMai'
import nodemailer from 'nodemailer';
import KhachHang from '../model/KhachHang.js';
import mongoose from 'mongoose';
import jwt from "jsonwebtoken";
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log("Full Authorization Header:", authHeader);
  const token = authHeader && authHeader.split(' ')[1];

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
    req.userId = user.id || user.userId;

    if (!req.userId) {
      console.log("Không tìm thấy userId trong token");
      return res.status(401).json({ thongBao: "Token không chứa userId." });
    }

    next();
  });
};

export const getUserCarBookings = async (req, res) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: No user ID in token.' });
    }

    const bookings = await DatCar.find({ userId })
      .populate('carId', 'tenXe loaiXe hinhAnh giaTheoNgay soChoNgoi coTaiXe thoiLuongGio') // chỉnh field tùy Car model
      .sort({ createdAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    console.error('Error fetching car bookings:', error);
    return res.status(500).json({ message: 'Lỗi server khi lấy danh sách đặt xe.' });
  }
};

export const createBooking = async (req, res) => {
  try {
    console.log('Received car booking request:', req.body);

    const {
      carId,
      userId,
      pickupLocation,
      dropoffLocation,
      pickupDate,
      dropoffDate,
      numberOfGuests,
      promoCode,
      specialRequest,
      paymentMethod,
    } = req.body;

    const missingFields = [];
    if (!carId) missingFields.push('carId');
    if (!userId) missingFields.push('userId');
    if (!pickupLocation) missingFields.push('pickupLocation');
    if (!dropoffLocation) missingFields.push('dropoffLocation');
    if (!pickupDate) missingFields.push('pickupDate');
    if (!dropoffDate) missingFields.push('dropoffDate');
    if (!numberOfGuests) missingFields.push('numberOfGuests');

    if (missingFields.length > 0) {
      return res.status(400).json({
        error: `Missing required fields: ${missingFields.join(', ')}`,
      });
    }

    const allowedMethods = ['Tiền mặt', 'Chuyển khoản ngân hàng', 'MoMo', 'VNPay'];
    if (paymentMethod && !allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({
        error: `Invalid paymentMethod. Must be one of: ${allowedMethods.join(', ')}`,
      });
    }

    const khachHang = await mongoose.model('KhachHang').findById(userId);
    if (!khachHang) return res.status(404).json({ error: 'Khách hàng không tồn tại' });

    const car = await mongoose.model('Car').findById(carId);
    if (!car) return res.status(404).json({ error: 'Xe không tồn tại' });

    if (numberOfGuests > car.soChoNgoi) {
      return res.status(400).json({
        error: `Số khách (${numberOfGuests}) vượt quá số chỗ (${car.soChoNgoi})`,
      });
    }

    const pickup = new Date(pickupDate);
    const dropoff = new Date(dropoffDate);
    if (isNaN(pickup.getTime()) || isNaN(dropoff.getTime()))
      return res.status(400).json({ error: 'Ngày không hợp lệ' });

    if (pickup >= dropoff)
      return res.status(400).json({ error: 'Ngày nhận xe phải trước ngày trả xe' });

    const durationDays = Math.ceil((dropoff - pickup) / (1000 * 60 * 60 * 24));
    const originalPrice = car.giaTheoNgay * durationDays;

    let discountPercentage = 0;
    if (promoCode) {
      const promo = await mongoose.model('KhuyenMai').findOne({ tenKhuyenMai: promoCode });
      if (!promo) {
        return res.status(400).json({ error: `Mã khuyến mãi không hợp lệ: ${promoCode}` });
      }
      if (new Date(promo.ngayKetThuc) < new Date()) {
        return res.status(400).json({ error: `Mã khuyến mãi ${promoCode} đã hết hạn` });
      }
      discountPercentage = promo?.phanTramGiam ? promo.phanTramGiam / 100 : 0;
    }

    const totalPrice = originalPrice * (1 - discountPercentage);

    const newBooking = new DatCar({
      userId,
      carId,
      pickupLocation,
      dropoffLocation,
      pickupDate,
      dropoffDate,
      numberOfGuests,
      originalPrice,
      totalPrice,
      discountPercentage,
      promoCode,
      specialRequest,
      paymentMethod,
      status: 'Pending',
      paymentStatus: 'Unpaid',
    });

    const saved = await newBooking.save();
    console.log(`Car booking created: ${saved._id}`);
    res.status(201).json(saved);
  } catch (err) {
    console.error('Lỗi khi tạo đơn đặt xe:', err);
    res.status(500).json({ error: err.message });
  }
};

export const getAllBookings = async (req, res) => {
  try {
    
    const donViVanChuyenId = req.userId;
    const cars = await Car.find({ donViVanChuyenId }).select('_id');
    const carIds = cars.map(car => car._id);
    let datCarQuery = {
      carId: { $in: carIds } 
    };
    const { status, search } = req.query;
    if (status && status !== 'all') { 
      datCarQuery.status = status; // Thêm điều kiện lọc trạng thái vào truy vấn
    }

 
    if (search) {
     
      const matchingUsers = await User.find({
        name: { $regex: search, $options: 'i' }
      }).select('_id'); // Chỉ lấy _id

      const matchingUserIds = matchingUsers.map(user => user._id);
      if (matchingUserIds.length === 0) {
        return res.status(200).json([]);
      }

     
      datCarQuery.userId = { $in: matchingUserIds };
    }
    const bookings = await DatCar.find(datCarQuery)
      .populate('userId', 'name email phone') // Populate thông tin người dùng
      .populate('carId', 'tenXe giaTheoNgay soChoNgoi'); // Populate thông tin xe

    res.status(200).json(bookings);
  } catch (err) {
    console.error("Lỗi khi tải danh sách đơn đặt xe:", err); // Log lỗi chi tiết để debug
    res.status(500).json({ thongBao: err.message || "Đã xảy ra lỗi máy chủ khi tải danh sách đặt xe." });
  }
};
export const getBookingById = async (req, res) => {
  try {
    const booking = await DatCar.findById(req.params.id)
      .populate('userId', 'name email phone')
      .populate('carId', 'tenXe giaTheoNgay soChoNgoi');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateBooking = async (req, res) => {
  try {
    const updatedBooking = await DatCar.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedBooking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json(updatedBooking);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteBooking = async (req, res) => {
  try {
    const deletedBooking = await DatCar.findByIdAndDelete(req.params.id);
    if (!deletedBooking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json({ message: 'Booking deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getBookingsByUser = async (req, res) => {
  try {
    const bookings = await DatCar.find({ userId: req.params.userId })
      .populate('carId', 'tenXe giaTheoNgay soChoNgoi');
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// export const updatePaymentStatus = async (req, res) => {
//   try {
//     const { paymentStatus } = req.body;
//     if (!['Unpaid', 'Paid', 'Refunded'].includes(paymentStatus)) {
//       return res.status(400).json({ error: 'Invalid payment status' });
//     }
//     const updatedBooking = await DatCar.findByIdAndUpdate(
//       req.params.id,
//       { paymentStatus },
//       { new: true }
//     );
//     if (!updatedBooking) return res.status(404).json({ error: 'Booking not found' });
//     res.status(200).json(updatedBooking);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// };

export const getBookings = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status && status !== 'all' && ['Pending', 'Confirmed', 'Cancelled', 'Completed'].includes(status)) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { 'userId.name': { $regex: search, $options: 'i' } },
        { 'carId.tenXe': { $regex: search, $options: 'i' } },
      ];
    }

    const bookings = await DatCar.find(query)
      .populate('userId', 'name email')
      .populate('carId', 'tenXe giaTheoNgay');
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Confirmed', 'Cancelled', 'Completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const booking = await DatCar.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json({ message: 'Booking status updated', booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const searchBookings = async (req, res) => {
  try {
    const { keyword } = req.query;
    const regex = new RegExp(keyword, 'i');
    const bookings = await DatCar.find({
      userId: {
        $in: await mongoose.model('KhachHang').find({
          $or: [
            { name: regex },
            { email: regex },
            { phone: regex },
          ],
        }).distinct('_id'),
      },
    })
      .populate('userId', 'name email phone')
      .populate('carId', 'tenXe giaTheoNgay soChoNgoi');

    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getCompletedBookingsByUser = async (req, res) => {
  try {
    const bookings = await DatCar.find({
      userId: req.params.userId,
      status: 'Completed',
      paymentStatus: 'Paid',
    })
      .populate('carId', 'tenXe giaTheoNgay soChoNgoi');
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const booking = await DatCar.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (!['Pending', 'Confirmed'].includes(booking.status)) {
      return res.status(400).json({ error: 'Only Pending or Confirmed bookings can be cancelled' });
    }
    booking.status = 'Cancelled';
    await booking.save();
    res.status(200).json({ message: 'Booking cancelled successfully', booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
export const approveBooking = async (req, res) => {
  try {
    const booking = await DatCar.findById(req.params.id).populate('userId');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    if (booking.status !== 'Pending') {
      return res.status(400).json({ error: 'Only pending bookings can be approved' });
    }

    booking.status = 'Confirmed';
    await booking.save();

    const customer = booking.userId;

    // ✅ Gửi socket khi duyệt
    const io = req.app.get("io");
    if (customer && customer._id) {
      console.log("📤 Gửi socket duyệt đặt xe đến:", customer._id.toString());

      io.to(customer._id.toString()).emit("booking_approved", {
        type: "Xe",
        title: "Đơn đặt xe được duyệt",
        message: `Đơn đặt xe mã ${booking._id} đã được duyệt.`,
        bookingId: booking._id,
        status: booking.status,
      });

      console.log("✅ Đã gửi socket car_booking_approved");
    }

    // ✅ Gửi email
    if (customer && customer.email) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: customer.email,
        subject: 'Xác nhận đặt xe thành công',
        html: `
          <h3>Chào ${customer.name},</h3>
          <p>Đơn đặt xe của bạn đã được <strong>xác nhận</strong>.</p>
          <ul>
            <li>Xe: ${booking.carId}</li>
            <li>Ngày nhận xe: ${new Date(booking.pickupDate).toLocaleDateString()}</li>
            <li>Ngày trả xe: ${new Date(booking.dropoffDate).toLocaleDateString()}</li>
            <li>Vị trí nhận: ${booking.pickupLocation}</li>
            <li>Vị trí trả: ${booking.dropoffLocation}</li>
            <li>Giá tổng: ${booking.totalPrice.toLocaleString()} VND</li>
          </ul>
          <p>Cảm ơn bạn đã tin tưởng dịch vụ của chúng tôi.</p>
        `,
      };

      await transporter.sendMail(mailOptions);
    }

    res.status(200).json({ message: 'Booking approved, socket + email sent', booking });
  } catch (err) {
    console.error("❌ approveBooking error:", err);
    res.status(500).json({ error: err.message });
  }
};

export const rejectBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }

    if (!reason || reason.trim() === '') {
      return res.status(400).json({ error: 'Rejection reason is required' });
    }

    const booking = await DatCar.findById(id).populate('userId');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    if (booking.status !== 'Pending') {
      return res.status(400).json({ error: 'Only pending bookings can be rejected' });
    }

    booking.status = 'Cancelled';
    booking.specialRequest = `Lý do từ chối: ${reason}`;
    await booking.save();

    const customer = booking.userId;

    // ✅ Gửi socket từ chối
    const io = req.app.get("io");
    if (customer && customer._id) {
      console.log("📤 Gửi socket từ chối đặt xe đến:", customer._id.toString());

      io.to(customer._id.toString()).emit("booking_rejected", {
        type: "Xe",
        title: "Đơn đặt xe bị từ chối",
        message: `Đơn đặt xe mã ${booking._id} đã bị từ chối. Lý do: ${reason}`,
        bookingId: booking._id,
        status: "Cancelled",
      });

      console.log("✅ Đã gửi socket car_booking_rejected");
    }

    // ✅ Gửi email từ chối
    const customerEmail = customer?.email;
    if (customerEmail) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: `"Travel App" <${process.env.EMAIL_USER}>`,
        to: customerEmail,
        subject: 'Thông báo từ chối đặt xe',
        html: `
          <p>Chào ${customer.name || 'quý khách'},</p>
          <p>Đơn đặt xe của bạn đã bị từ chối.</p>
          <p><strong>Lý do:</strong> ${reason}</p>
          <p>Chúng tôi xin lỗi vì sự bất tiện này.</p>
        `,
      });
    }

    res.status(200).json({ message: 'Booking rejected, socket + email sent', booking });
  } catch (err) {
    console.error("❌ rejectBooking error:", err);
    res.status(500).json({ error: err.message });
  }
};


export const getCarBookingStats = async (req, res) => {
  try {
    const companyId = req.userId;

    console.log("Token userId (companyId):", companyId);

    if (!companyId) {
      console.warn("Không xác định được đơn vị vận chuyển từ token.");
      return res.status(401).json({ message: "Không xác định được đơn vị vận chuyển." });
    }

    const cars = await Car.find({ donViVanChuyenId: companyId }).select("_id");
    const carIds = cars.map((c) => c._id);

    console.log(`Số lượng xe lấy được: ${cars.length}`);
    console.log("Danh sách carIds:", carIds);

    const bookings = await DatCar.find({ carId: { $in: carIds } });

    console.log(`Tổng số booking lấy được: ${bookings.length}`);
    bookings.forEach((b, i) =>
      console.log(`   ${i + 1}. ID: ${b._id}, status: ${b.status}, paymentStatus: ${b.paymentStatus}`)
    );
    const stats = {
      total: bookings.length,
      confirmed: bookings.filter((b) => b.status === "Confirmed").length,
      pending: bookings.filter((b) => b.status === "Pending").length,
      cancelled: bookings.filter((b) => b.status === "Cancelled").length,
      completed: bookings.filter((b) => b.status === "Completed").length,
    };

    console.log("Thống kê tổng kết:", stats);

    res.json(stats);
  } catch (error) {
    console.error("Lỗi thống kê đơn đặt xe:", error);
    res.status(500).json({ message: "Lỗi máy chủ khi thống kê đơn đặt xe." });
  }
};


export const cancelCarBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await DatCar.findById(id);

    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy đơn" });
    }

    if (booking.userId.toString() !== req.userId) {
      return res.status(403).json({ message: "Bạn không có quyền hủy đơn này" });
    }

    if (booking.status !== 'Pending') {
      return res.status(400).json({ message: "Không thể hủy đơn đã xử lý" });
    }

    const diff = (Date.now() - new Date(booking.bookingDate).getTime()) / 1000 / 60;
    if (diff > 5) {
      return res.status(400).json({ message: "Đã quá 5 phút, không thể hủy" });
    }

   
    await DatCar.findByIdAndDelete(id);

    return res.status(200).json({ message: "Đã hủy và xóa đơn thành công" });
  } catch (err) {
    console.error("Lỗi khi hủy đơn đặt xe:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    if (!['Paid', 'Refunded'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Trạng thái thanh toán không hợp lệ!' });
    }

    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'ID không hợp lệ!' });
    }

    const booking = await DatCar.findById(id);
    if (!booking) {
      return res.status(404).json({ error: 'Không tìm thấy đơn đặt xe!' });
    }

    booking.paymentStatus = paymentStatus;
    await booking.save();

    return res.json({
      message:
        paymentStatus === 'Paid'
          ? 'Xác nhận thanh toán thành công.'
          : 'Hoàn tiền thành công.',
    });
  } catch (error) {
    console.error('❌ Lỗi cập nhật trạng thái thanh toán:', error);
    return res.status(500).json({ error: 'Đã xảy ra lỗi máy chủ.' });
  }
};