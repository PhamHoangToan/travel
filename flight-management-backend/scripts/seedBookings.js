const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Flight = require("../models/Flight");
const Passenger = require("../models/Passenger");
require("dotenv").config();

mongoose.connect(process.env.MONGO_URI);

const seedBookings = async () => {
  const flight = await Flight.findOne({
    maChuyenBay: "VN123",
  });
  const passenger = await Passenger.findOne({ email: "vana@gmail.com" });

  const booking = new Booking({
    flightId: flight._id,
    passengerId: passenger._id,
    maVe: "VN123-001",
    trangThai: "Đã thanh toán",
  });

  await booking.save();

  // Trừ ghế còn lại
  flight.soGheConLai -= 1;
  await flight.save();

  console.log("✅ Đã tạo booking");
  mongoose.disconnect();
};

seedBookings();
