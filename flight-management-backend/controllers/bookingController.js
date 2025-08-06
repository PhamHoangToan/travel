const Booking = require('../models/Booking');
const Flight = require('../models/Flight');
exports.createBooking = async (req, res) => {
  try {
    const {
      flightId,
      passengerId,
      seatNumber,
      seatClass,
      price,
      note
    } = req.body;

    if (!flightId || !passengerId || !seatNumber) {
      return res.status(400).json({ message: 'Thiếu thông tin bắt buộc' });
    }

    const flight = await Flight.findById(flightId);
    if (!flight) {
      return res.status(404).json({ message: 'Không tìm thấy chuyến bay' });
    }

    const seat = flight.seats.find(s => s.seatNumber === seatNumber);
    if (!seat) {
      return res.status(400).json({ message: 'Ghế không tồn tại trong chuyến bay này' });
    }

    const existingBooking = await Booking.findOne({
      flightId,
      seatNumber
    });

    // 🔁 Nếu ghế đã bị đánh dấu là không còn trống
    if (!seat.isAvailable) {
      if (existingBooking) {
        // ✅ Nếu đã có booking -> là ghế thực sự đã được đặt
        if (existingBooking.passengerId.toString() === passengerId.toString()) {
          return res.status(200).json({
            message: '✅ Ghế đã được đặt bởi hành khách này trước đó',
            booking: existingBooking
          });
        }

        return res.status(200).json({
          message: '⚠️ Ghế đã được đặt bởi người khác',
          skip: true
        });
      }

      // ⚠️ Nếu ghế bị đánh dấu đã đặt, nhưng chưa có booking trong DB ⇒ Cho phép đặt tiếp
      seat.isAvailable = false;
      flight.soGheConLai = Math.max(0, flight.soGheConLai - 1);
      await flight.save();

      const booking = await Booking.create({
        flightId,
        passengerId,
        seatNumber,
        seatClass,
        price,
        note
      });

      return res.status(201).json({
        message: '✅ Đặt vé thành công (ghế từng bị đánh dấu nhưng chưa có booking)',
        booking
      });
    }

    // ✅ Trường hợp ghế còn trống thực sự
    seat.isAvailable = false;
    flight.soGheConLai = Math.max(0, flight.soGheConLai - 1);
    await flight.save();

    const booking = await Booking.create({
      flightId,
      passengerId,
      seatNumber,
      seatClass,
      price,
      note
    });

    return res.status(201).json({
      message: '✅ Đặt vé thành công',
      booking
    });
  } catch (err) {
    console.error('❌ Lỗi khi tạo booking:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: err.message });
  }
};


exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('flightId')
      .populate('passengerId');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('flightId')
      .populate('passengerId');
    if (!booking) return res.status(404).json({ message: 'Không tìm thấy vé' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Không tìm thấy' });

    const flight = await Flight.findById(booking.flightId);
    if (flight) {
      // Cộng lại ghế còn lại
      flight.soGheConLai += 1;

      // Đánh dấu ghế là available
      const seat = flight.seats.find(s => s.seatNumber === booking.seatNumber);
      if (seat) seat.isAvailable = true;

      await flight.save();
    }

    await Booking.findByIdAndDelete(req.params.id);

    res.json({ message: 'Đã xoá vé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const booking = await Booking.findById(id);
    if (!booking) return res.status(404).json({ message: 'Không tìm thấy đơn đặt vé' });

    if (booking.status !== 'pending') {
      return res.status(400).json({ message: 'Đơn đã được xử lý trước đó' });
    }

    booking.status = status;
    await booking.save();

    const flight = await Flight.findById(booking.flightId);
    if (flight && status === 'rejected') {
      // Cộng lại ghế
      flight.soGheConLai += 1;

      // Đánh dấu ghế là available
      const seat = flight.seats.find(s => s.seatNumber === booking.seatNumber);
      if (seat) seat.isAvailable = true;

      await flight.save();
    }

    res.json({ message: `Cập nhật trạng thái thành công: ${status}`, booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
