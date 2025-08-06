import DatCar from "../model/DatCar.js";
import DonDatPhong from "../model/DonDatPhong.js";
import DatVeCabin from "../model/DatVeCabin.js";
import Booking from "../model/Booking.js"; // flight booking
import jwt from "jsonwebtoken";
import { Admin } from "../model/Admin"; 

export const authenticateToken = async (req, res, next) => {
  const authHeader = req.header("Authorization");
  const token = authHeader?.split(" ")[1];

  if (!token) {
    return res
      .status(401)
      .json({ message: "Access denied. No token provided." });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET is not defined in .env file");
    return res
      .status(500)
      .json({ message: "Server misconfiguration. JWT_SECRET missing." });
  }

  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.id;
    const user = await Admin.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    req.user = {
      _id: user._id,
      role: user.role, 
    };

    console.log(" Token verified for user:", req.user);
    next();
  } catch (err) {
    console.error("Invalid token:", err.message);
    return res.status(403).json({ message: "Invalid or expired token." });
  }
};

export const getTripOverviewStats = async (req, res) => {
  try {
    const { role } = req.user;

    if (role === "admin") {
      const [car, room, cabin, flight] = await Promise.all([
        DatCar.aggregate([
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$totalPrice" },
              totalBookings: { $sum: 1 },
            },
          },
        ]),
        DonDatPhong.aggregate([
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$totalPrice" },
              totalBookings: { $sum: 1 },
            },
          },
        ]),
        DatVeCabin.aggregate([
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$totalPrice" },
              totalBookings: { $sum: 1 },
            },
          },
        ]),
        Booking.aggregate([
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$totalPrice" },
              totalBookings: { $sum: 1 },
            },
          },
        ]),
      ]);

      // Giá trị an toàn nếu không có dữ liệu
      const carStats = car[0] || { totalRevenue: 0, totalBookings: 0 };
      const roomStats = room[0] || { totalRevenue: 0, totalBookings: 0 };
      const cabinStats = cabin[0] || { totalRevenue: 0, totalBookings: 0 };
      const flightStats = flight[0] || { totalRevenue: 0, totalBookings: 0 };

      return res.status(200).json({
        total: 
          carStats.totalBookings +
          roomStats.totalBookings +
          cabinStats.totalBookings +
          flightStats.totalBookings,
        revenue: {
          car: carStats.totalRevenue,
          room: roomStats.totalRevenue,
          cabin: cabinStats.totalRevenue,
          flight: flightStats.totalRevenue,
        },
        bookings: {
          car: carStats.totalBookings,
          room: roomStats.totalBookings,
          cabin: cabinStats.totalBookings,
          flight: flightStats.totalBookings,
        },
        confirmed: 0,
        pending: 0,
        cancelled: 0,
        completed: 0,
      });
    }

    // Các role khác ...
    
  } catch (err) {
    console.error("Lỗi thống kê tổng quan:", err);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy thống kê tổng quan." });
  }
};
