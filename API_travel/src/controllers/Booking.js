import Booking from "../model/Booking.js";
import MayBay from "../model/MayBay.js";

export const getAllFlightBookings = async (req, res) => {
  try {
    // Lấy tất cả Booking và populate flightId
    const bookings = await Booking.find().populate('flightId');

    const result = bookings.map((booking) => {
      const flight = booking.flightId;

      // Xử lý passengers null hoặc không phải mảng
      let tenKhachHang = "Không rõ";
      if (Array.isArray(booking.passengers) && booking.passengers.length > 0) {
        tenKhachHang = booking.passengers[0]?.name || "Không rõ";
      }

      return {
        tenKhachHang,
        maChuyenBay: booking.bookingDetailsId || "N/A",
        hangBay: flight?.airlineName || "N/A",
        ngayBay: flight?.departureTime?.toISOString().split("T")[0] || "N/A",
        soGhe: Array.isArray(booking.selectedSeatNumbers) && booking.selectedSeatNumbers.length > 0
          ? booking.selectedSeatNumbers.join(", ")
          : "Chưa chọn",
        gia: booking.totalPrice || 0,
        trangThai: flight?.flightStatus || "N/A",
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error("Lỗi khi lấy danh sách đặt vé:", error);
    res.status(500).json({ success: false, message: "Lỗi server", error });
  }
};

export const getUserFlightBookings = async (req, res) => {
  try {
    // Fetch bookings for the authenticated user and populate flightId
    const bookings = await Booking.find({ userId: req.user.id }).populate('flightId');

    const result = bookings.map((booking) => {
      const flight = booking.flightId;

      return {
        _id: booking._id.toString(), // Map to id for frontend
        flightNumber: booking.bookingDetailsId || 'N/A', // Map to maChuyenBay
        airline: flight?.airlineName || 'N/A',
        departureTime: flight?.departureTime?.toISOString() || 'N/A',
        arrivalTime: flight?.arrivalTime?.toISOString() || 'N/A',
        departureAirport: flight?.departureAirport || 'N/A',
        arrivalAirport: flight?.arrivalAirport || 'N/A',
        totalPrice: booking.totalPrice || 0,
        status: flight?.flightStatus || 'pending', // Align with frontend status
        tenKhachHang: booking.passengers?.[0]?.name || 'Không rõ', // Keep for compatibility
        soGhe: booking.selectedSeatNumbers?.join(', ') || 'Chưa chọn',
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Lỗi khi lấy danh sách vé máy bay của người dùng:', error);
    res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
  }
};

export const getFlightBookingRevenueStats = async (req, res) => {
  try {
    // === 1. Doanh thu theo ngày
    const dailyStats = await Booking.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$bookingDate" },
          },
          total: { $sum: "$totalPrice" },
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
    console.log("dailyStats", dailyStats);

    // === 2. Doanh thu theo chuyến bay
    const byFlight = await Booking.aggregate([
      {
        $lookup: {
          from: "maybays",
          localField: "flightId",
          foreignField: "_id",
          as: "flight",
        },
      },
      { $unwind: "$flight" },
      {
        $group: {
          _id: "$flight.tenMayBay",
          total: { $sum: "$totalPrice" },
        },
      },
      {
        $project: {
          _id: 0,
          flightName: "$_id",
          total: 1,
        },
      },
    ]);
    console.log("byFlight", byFlight);

    // === 3. Doanh thu theo phương thức thanh toán
    const paymentStats = await Booking.aggregate([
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
    console.log("paymentStats", paymentStats);

    // === 4. Tổng quan
    const totalStats = await Booking.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: "$totalPrice" },
          totalBookings: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          total: 1,
          totalBookings: 1,
        },
      },
    ]);
    console.log("totalStats", totalStats);

    const overview = totalStats[0] || { total: 0, totalBookings: 0 };

    return res.status(200).json({
      daily: dailyStats,
      byFlight,
      payment: paymentStats,
      ...overview,
    });
  } catch (err) {
    console.error("Lỗi khi thống kê doanh thu vé máy bay:", err);
    res.status(500).json({ message: "Lỗi máy chủ khi thống kê doanh thu." });
  }
};

export const cancelFlightBooking = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy vé máy bay." });
    }

    // Kiểm tra thời gian đặt vé (chỉ cho huỷ trong 5 phút)
    const diffMinutes = (Date.now() - new Date(booking.bookingDate).getTime()) / 1000 / 60;
    if (diffMinutes > 5) {
      return res.status(400).json({ message: "Đã quá 5 phút, không thể huỷ." });
    }

    // Huỷ (xoá hoặc cập nhật trạng thái)
    await Booking.findByIdAndDelete(id);

    return res.status(200).json({ message: "Huỷ vé máy bay thành công." });
  } catch (err) {
    console.error("Lỗi huỷ vé máy bay:", err);
    return res.status(500).json({ message: "Lỗi server." });
  }
};
