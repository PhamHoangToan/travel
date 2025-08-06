import TourBooking from '../model/TourBooking.js';
import jwt from 'jsonwebtoken';
import Tour from '../model/Tour.js';
import KhachHang from '../model/KhachHang.js';
import sendEmail from '../utils/sendEmail.js';
import mongoose from 'mongoose';
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Không có token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.userId || decoded._id || decoded.id };
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Token không hợp lệ' });
  }
};

export const getUserTourBookings = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const bookings = await TourBooking.find({ userId })
      .populate('tourId', 'tourName duration price image')
      .populate('optionId', 'title price')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
export const createTourBooking = async (req, res) => {
  try {
    const {
      tourId,
      optionId,
      adultCount,
      childCount,
      totalAmount,
      paymentMethod,
      specialRequest,
    } = req.body;

    if (!tourId || !optionId || !paymentMethod) {
      return res.status(400).json({ message: 'Thiếu dữ liệu' });
    }

    const slotsToBook = (adultCount || 0) + (childCount || 0);

    // 1. Tìm tour để kiểm tra còn đủ chỗ không
    const tour = await Tour.findById(tourId);
    if (!tour) {
      return res.status(404).json({ message: 'Tour không tồn tại' });
    }

    if (tour.availableSlots < slotsToBook) {
      return res.status(400).json({
        message: `Không đủ chỗ. Chỉ còn ${tour.availableSlots} slot.`,
      });
    }

    // 2. Tạo đơn đặt tour
    const booking = new TourBooking({
      tourId,
      optionId,
      userId: req.user.id,
      adultCount,
      childCount,
      totalAmount,
      paymentMethod,
      specialRequest: specialRequest || '',
    });

    await booking.save();

    // 3. Cập nhật slot
    tour.availableSlots -= slotsToBook;

    // Nếu hết chỗ, cập nhật luôn trạng thái
    if (tour.availableSlots === 0) {
      tour.status = 'Full';
    }

    await tour.save();

    res.status(201).json({
      message: 'Đặt tour thành công',
      _id: booking._id,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

export const approveTourBooking = async (req, res) => { 
  try {
    const { id } = req.params;

    const booking = await TourBooking.findById(id).populate('userId').populate('tourId');
    if (!booking) {
      return res.status(404).json({ message: 'Không tìm thấy đơn đặt tour' });
    }

    booking.status = 'Confirmed';
    await booking.save();

    const user = booking.userId;
    const tour = booking.tourId;

    // ✅ Gửi socket duyệt đơn tour
    const io = req.app.get("io");
    if (user && user._id) {
      console.log("📤 Gửi socket approve_tour đến:", user._id.toString());

      io.to(user._id.toString()).emit("booking_approved", {
        type: "tour",
        title: "Đơn đặt tour được duyệt",
        message: `Đơn tour ${booking._id} đã được xác nhận.`,
        bookingId: booking._id,
        status: "Confirmed"
      });

      console.log("✅ Đã gửi socket tour_booking_approved");
    }

    // ✅ Gửi email
    if (user && user.email) {
      const subject = 'Xác nhận đặt tour thành công';
      const htmlContent = `
        <p>Xin chào ${user.name},</p>
        <p>Đơn đặt tour <strong>${tour.tourName}</strong> của bạn đã được xác nhận.</p>
        <p><strong>Thời gian:</strong> ${new Date(tour.startDate).toLocaleDateString()} - ${new Date(tour.endDate).toLocaleDateString()}</p>
        <p><strong>Điểm khởi hành:</strong> ${tour.departureLocation}</p>
        <p><strong>Giá:</strong> ${tour.price.toLocaleString()} VND</p>
        <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi.</p>
      `;
      await sendEmail(user.email, subject, htmlContent);
    }

    res.json({ message: 'Duyệt đơn thành công và đã gửi email + socket thông báo', booking });
  } catch (error) {
    console.error('Lỗi duyệt đơn tour:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};

export const markBookingAsPaid = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await TourBooking.findById(id);
    if (!booking) return res.status(404).json({ message: 'Không tìm thấy đơn đặt tour' });

    booking.paymentStatus = 'Paid';
    await booking.save();

    res.json({ message: 'Cập nhật trạng thái thanh toán thành công', booking });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server' });
  }
};

export const rejectTourBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { lyDoTuChoi } = req.body;

    if (!lyDoTuChoi || lyDoTuChoi.trim() === '') {
      return res.status(400).json({ message: 'Vui lòng nhập lý do từ chối' });
    }

    const booking = await TourBooking.findById(id).populate('userId').populate('tourId');
    if (!booking) {
      return res.status(404).json({ message: 'Không tìm thấy đơn đặt tour' });
    }

    if (booking.status === 'Rejected') {
      return res.status(400).json({ message: 'Đơn đã bị từ chối trước đó' });
    }

    booking.status = 'Rejected';
    await booking.save();

    const user = booking.userId;
    const tour = booking.tourId;

    // ✅ Gửi socket từ chối tour
    const io = req.app.get("io");
    if (user && user._id) {
      console.log("📤 Gửi socket reject_tour đến:", user._id.toString());

      io.to(user._id.toString()).emit("booking_rejected", {
        type: "tour",
        title: "Đơn đặt tour bị từ chối",
        message: `Đơn tour ${booking._id} đã bị từ chối. Lý do: ${lyDoTuChoi}`,
        bookingId: booking._id,
        status: "Rejected"
      });

      console.log("✅ Đã gửi socket tour_booking_rejected");
    }

    // ✅ Gửi email từ chối
    if (user && user.email) {
      const subject = 'Thông báo từ chối đơn đặt tour';
      const htmlContent = `
        <p>Xin chào ${user.name || 'Quý khách'},</p>
        <p>Đơn đặt tour <strong>${tour.tourName}</strong> của bạn đã bị từ chối.</p>
        <p><strong>Lý do từ chối:</strong> ${lyDoTuChoi}</p>
        <p>Nếu bạn có thắc mắc hoặc cần hỗ trợ, vui lòng liên hệ lại với chúng tôi.</p>
        <p>Trân trọng,</p>
        <p>Đội ngũ hỗ trợ</p>
      `;
      await sendEmail(user.email, subject, htmlContent);
    }

    res.json({ message: 'Từ chối đơn thành công và đã gửi email + socket', booking });
  } catch (error) {
    console.error('Lỗi từ chối đơn tour:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};


export const cancelTourBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await TourBooking.findById(id);

    if (!booking) return res.status(404).json({ message: 'Không tìm thấy booking' });

    if (booking.userId.toString() !== req.user.id)
      return res.status(403).json({ message: 'Không có quyền hủy booking này' });

    if (booking.status !== 'Pending')
      return res.status(400).json({ message: 'Tour đã xử lý, không thể hủy' });

    const minutes = (Date.now() - new Date(booking.createdAt)) / 1000 / 60;
    if (minutes > 5)
      return res.status(400).json({ message: 'Đã quá 5 phút, không thể hủy' });

    await TourBooking.deleteOne({ _id: id });

    return res.status(200).json({ message: 'Đã hủy tour thành công' });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi server' });
  }
};

export const getAllTourBookings = async (req, res) => {
  try {
    const companyId = req.user?.id;
    if (!companyId) {
      return res.status(401).json({ message: 'Không xác định được đơn vị vận chuyển.' });
    }

    const tours = await Tour.find({ transportCompanyId: companyId }).select('_id');
    const tourIds = tours.map(tour => tour._id);

    let bookingQuery = { tourId: { $in: tourIds } };
    const { status, search } = req.query;

    if (status && status !== 'all') {
      bookingQuery.status = status;
    }

    if (search) {
      const matchingUsers = await KhachHang.find({
        name: { $regex: search, $options: 'i' }
      }).select('_id');

      const userIds = matchingUsers.map(u => u._id);
      if (userIds.length === 0) return res.status(200).json([]);

      bookingQuery.userId = { $in: userIds };
    }

    const bookings = await TourBooking.find(bookingQuery)
      .populate('userId', 'name email phone')
      .populate('tourId', 'tourName')
      .populate('optionId', 'title price')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi server' });
  }
};

export const getTourBookingStats = async (req, res) => {
  try {
    const companyId = req.user?.id;
    if (!companyId) return res.status(401).json({ message: 'Unauthorized' });

    const tours = await Tour.find({ transportCompanyId: companyId }).select('_id tourName');
    const tourIds = tours.map(t => t._id);
    const tourMap = Object.fromEntries(tours.map(t => [t._id.toString(), t.tourName]));

    const daily = await TourBooking.aggregate([
      { $match: { tourId: { $in: tourIds } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          total: 1
        }
      }
    ]);

    const byTour = await TourBooking.aggregate([
      { $match: { tourId: { $in: tourIds } } },
      {
        $group: {
          _id: '$tourId',
          total: { $sum: 1 }
        }
      }
    ]);

    const byTourMapped = byTour.map(t => ({
      tourName: tourMap[t._id.toString()] || 'Không rõ',
      total: t.total
    }));

    const payment = await TourBooking.aggregate([
      { $match: { tourId: { $in: tourIds }, paymentStatus: 'Paid' } },
      {
        $group: {
          _id: '$paymentMethod',
          total: { $sum: '$totalAmount' }
        }
      },
      {
        $project: {
          _id: 0,
          method: '$_id',
          total: 1
        }
      }
    ]);

    res.json({
      daily,
      byTour: byTourMapped,
      payment
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server khi thống kê đơn đặt tour.' });
  }
};


export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "ID không hợp lệ!" });
    }

    if (!["Paid", "Refunded"].includes(paymentStatus)) {
      return res.status(400).json({ error: "Trạng thái thanh toán không hợp lệ!" });
    }

    const booking = await TourBooking.findByIdAndUpdate(
      id,
      { paymentStatus },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({ error: "Không tìm thấy đơn đặt tour!" });
    }

    res.json({ message: `Cập nhật trạng thái thanh toán thành công!`, booking });
  } catch (err) {
    console.error("❌ Lỗi khi cập nhật trạng thái thanh toán:", err);
    res.status(500).json({ error: "Lỗi máy chủ nội bộ!" });
  }
};

