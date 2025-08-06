const Flight = require('../models/Flight');
const multer = require('multer');
const path = require('path');

// Cấu hình lưu trữ file
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, './uploads'); // Thư mục lưu trữ ảnh
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

// Khởi tạo multer
const upload = multer({ storage });

// 🔹 Tạo chuyến bay mới
const addFlight = async (req, res) => {
 
  try {
    const {
      maChuyenBay,
      hangHangKhong,
      diemDi,
      diemDen,
      ngayGioKhoiHanh,
      thoiGianBay,
      tongSoGhe,
      soGheConLai,
      giaVe,
      trangThai,
      return: isReturn,
      seats
    } = req.body;

    const flightImage = req.files?.flightImage?.[0]?.path || null;
    const seatImages = req.files?.seatImages || [];

    const parsedSeats = typeof seats === 'string' ? JSON.parse(seats) : seats;

    // Gắn ảnh vào từng ghế dựa trên index
    parsedSeats.forEach((seat, index) => {
      if (seatImages[index]) {
        seat.seatImage = seatImages[index].path;
      }
    });

    const newFlight = new Flight({
      maChuyenBay,
      hangHangKhong,
      diemDi,
      diemDen,
      ngayGioKhoiHanh,
      thoiGianBay,
      tongSoGhe,
      soGheConLai,
      giaVe,
      trangThai,
      return: isReturn || false,
      flightImage,
      seats: parsedSeats
    });

    await newFlight.save();
    res.status(201).json(newFlight);
  } catch (error) {
    console.error('Error adding flight:', error);
    res.status(500).json({ message: error.message });
  }
};


// 🔹 Lấy tất cả chuyến bay
const getAllFlights = async (req, res) => {
  try {
    const flights = await Flight.find();
    if (flights.length === 0) {
      return res.status(404).json({ message: 'Không có chuyến bay nào' });
    }
    res.json(flights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🔹 Lấy chuyến bay theo ID
const getFlightById = async (req, res) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) return res.status(404).json({ message: 'Không tìm thấy chuyến bay' });
    res.json(flight);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🔹 Cập nhật chuyến bay
const updateFlight = async (req, res) => {
  try {
    const updateData = req.body;

    if (req.file) {
      updateData.flightImage = req.file.path;
    }

    if (updateData.seats && typeof updateData.seats === 'string') {
      updateData.seats = JSON.parse(updateData.seats);
    }

    const flight = await Flight.findByIdAndUpdate(req.params.id, updateData, { new: true });

    if (!flight) return res.status(404).json({ message: 'Chuyến bay không tồn tại' });
    res.json(flight);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🔹 Xoá chuyến bay
const deleteFlight = async (req, res) => {
  try {
    const flight = await Flight.findByIdAndDelete(req.params.id);
    if (!flight) return res.status(404).json({ message: 'Chuyến bay không tồn tại' });
    res.json({ message: 'Đã xoá chuyến bay' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🔹 Tìm kiếm chuyến bay
const searchFlights = async (req, res) => {
  try {
    const { origin, destination, date } = req.query;
    const startDate = new Date(date);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 1);

    const flights = await Flight.find({
      diemDi: origin,
      diemDen: destination,
      ngayGioKhoiHanh: { $gte: startDate, $lt: endDate }
    });

    if (flights.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy chuyến bay nào' });
    }

    res.json(flights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🔹 Lấy chuyến bay khứ hồi
const getReturnFlights = async (req, res) => {
  const { destination, departure } = req.params;
  try {
    const returnFlights = await Flight.find({
      return: true,
      diemDen: destination,
      diemDi: departure
    });

    if (returnFlights.length > 0) {
      res.status(200).json(returnFlights);
    } else {
      res.status(404).json({ message: 'No return flights found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔹 Chi tiết chuyến bay
const Booking = require('../models/Booking'); // import model Booking

const getFlightDetails = async (req, res) => {
  try {
    const flightId = req.params.flightId;
    const flight = await Flight.findById(flightId);

    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }

    // Lấy danh sách các seatNumber đã được đặt cho flight này
    const bookings = await Booking.find({ flightId: flight._id });
    const bookedSeats = bookings.map(b => b.seatNumber);

    // Gắn thêm isAvailable cho từng ghế
    const updatedSeats = flight.seats.map(seat => {
      return {
        ...seat._doc, // nếu seat là subdocument
        isAvailable: !bookedSeats.includes(seat.seatNumber)
      };
    });

    res.json({
      maChuyenBay: flight.maChuyenBay,
      hangHangKhong: flight.hangHangKhong,
      diemDi: flight.diemDi,
      diemDen: flight.diemDen,
      ngayGioKhoiHanh: flight.ngayGioKhoiHanh,
      thoiGianBay: flight.thoiGianBay,
      flightImage: flight.flightImage,
      seats: updatedSeats
    });
  } catch (error) {
    console.error('❌ Error fetching flight details:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// 🔹 Export
module.exports = {
  upload,
  addFlight,
  getAllFlights,
  getFlightById,
  updateFlight,
  deleteFlight,
  searchFlights,
  getFlightDetails,
  getReturnFlights
};
