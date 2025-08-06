import express from "express";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./config/db";

// Router imports
import khachHangRouter from "./routers/KhachHang";
import ChuKhachSanRouter from "./routers/ChuKhachSan";
import ChuDuThuyenRouter from "./routers/ChuDuThuyen";
import HangHangKhongRouter from "./routers/HangHangKhong";
import ThanhPhoRouter from "./routers/ThanhPho";
import PhongRouter from "./routers/Phong";
import AdminRouter from "./routers/Admin";
import KhachSanRouter from "./routers/KhachSanRouter";
import TintucRouter from "./routers/Tintuc";
import DonDatPhongRouter from "./routers/dondatphong";
import Payment from "./routers/payment";
import Flight from "./routers/Maybay";
import paymentrom from "./routers/paymentroom";
import Loaiphong from "./routers/Loaiphong";
import DichVu from "./routers/DichVu";
import DanhGia from "./routers/DanhGia";
import VNPAY from "./routers/VNPAY";
import Booking from "./routers/Booking";
import khuyenMai from "./routers/khuyenMai";
import DuThuyenRouter from "./routers/DuThuyen";
import CabinRouter from "./routers/Cabin";
import LichTrinhRouter from "./routers/LichTrinh";
import DatVeCabinRouter from "./routers/DatVecabin";
import DonViVanChuyenRouter from "./routers/DonViVanChuyen";
import ChiPhiRouter from "./routers/ChiPhi";
import PhuongTienRouter from "./routers/PhuongTien";
import TourRouter from "./routers/Tour";
import DatTourRouter from "./routers/DatTour";
import paymentcabin from "./routers/paymentcabin";
import authRoutes from "./routers/authRoutes.js";
import CarRoutes from "./routers/Car.js";
import DatCarRoutes from "./routers/DatCar.js";
import paymentcar from "./routers/paymentCar.js";
import protectedRoutes from "./routers/protectedRoutes.js";
import checkoutRoutes from "./routers/checkout.js";
import MoMoCheckoutRoutes from "./routers/momoCheckout.js";
import DiaDiemDuLichRoutes from "./routers/DiaDiemDuLich.js";
import tourOptionRoutes from "./routers/tourOption.js";
import tourBookingRoutes from "./routers/tourBooking.js";
import paymentTourRoutes from "./routers/momoTourPayment.js";
import getTripOverviewStats from "./routers/getTripOverviewStats.js";
import aiRoutes from "./routers/aiRoute.js";
import { startRejectUnpaidBookingsJob } from "./controllers/donDatPhong";
import itineraryTemplateRoutes from './routers/itineraryTemplateRoutes.js';

import "./tasks/autoLockTask.js";

dotenv.config();

// Khởi tạo app & server
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
     origin: ["http://localhost:3002", "*"], // chỉnh lại nếu dùng domain khác
    credentials: true
  }
});
server.listen(3001, "0.0.0.0", () => {
  console.log("🚀 Server is running on port 3001");
});

// Gắn io vào app để dùng trong controller
app.set("io", io);

// Log request
app.use((req, res, next) => {
  console.log(`[${req.method}] ${req.originalUrl}`);
  next();
});

// Middleware
app.use(cors({
  origin: "http://localhost:3002",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());

// Kết nối MongoDB
if (!process.env.DB_URI) {
  console.error("❌ DB_URI chưa được cấu hình trong .env");
  process.exit(1);
}
connectDB(process.env.DB_URI);

// Route xử lý API
app.use('/api/itinerary-templates', itineraryTemplateRoutes);
app.use('/api', aiRoutes);
app.use("/api", khachHangRouter);
app.use("/api", ChuKhachSanRouter);
app.use("/api", HangHangKhongRouter);
app.use("/api", ThanhPhoRouter);
app.use("/api", PhongRouter);
app.use("/api", AdminRouter);
app.use("/api", KhachSanRouter);
app.use("/api", TintucRouter);
app.use("/api", DonDatPhongRouter);
app.use("/api", Payment);
app.use("/api", Flight);
app.use("/api", paymentrom);
app.use("/api", Loaiphong);
app.use("/api", DichVu);
app.use("/api", DanhGia);
app.use("/api", VNPAY);
app.use('/api', khuyenMai);
app.use("/api", Booking);
app.use("/api", ChuDuThuyenRouter);
app.use("/api", DuThuyenRouter);
app.use("/api", CabinRouter);
app.use("/api", LichTrinhRouter);
app.use("/api", DatVeCabinRouter);
app.use("/api", DonViVanChuyenRouter);
app.use("/api", ChiPhiRouter);
app.use("/api", PhuongTienRouter);
app.use('/api', CarRoutes);
app.use("/api", protectedRoutes);
app.use('/api', tourBookingRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api', MoMoCheckoutRoutes);
app.use("/api", DatTourRouter);
app.use("/api", paymentcabin);
app.use('/api', authRoutes);
app.use('/api', tourOptionRoutes);
app.use('/api', DatCarRoutes);
app.use("/api", paymentcar);
app.use("/api", getTripOverviewStats);
app.use('/api/paymentTour', paymentTourRoutes);
app.use('/api', DiaDiemDuLichRoutes);
app.use("/api", TourRouter);

// Static upload folder
app.use("/uploads", express.static("uploads"));

// Socket.IO handler
io.on("connection", (socket) => {
  console.log("🔌 Socket connected:", socket.id);

  socket.on("join", (userId) => {
    console.log(`👤 User ${userId} joined their room`);
    socket.join(userId); // join room theo userId
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected:", socket.id);
  });
});

// ✅ Khởi động job tự động từ chối đơn không thanh toán
startRejectUnpaidBookingsJob();

// ✅ Khởi chạy server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
});
export const viteNodeApp = app;