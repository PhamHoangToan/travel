import express from "express";
import http from "http";
import { Server } from "socket.io"; // đúng import socket.io phiên bản ES module
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./config/db.js"; // .js nếu dùng ES module
import allRoutes from "./routers/index.js"; // gom toàn bộ các router lại nếu cần

dotenv.config();

const app = express();
const server = http.createServer(app); // ✅ Tạo server từ app
const io = new Server(server, {
  cors: {
    origin: "*", // hoặc origin cụ thể như "http://localhost:3002"
    methods: ["GET", "POST"]
  }
});

// ✅ Gán io vào app để dùng trong controller
app.set("io", io);

// ✅ Middleware và routes
app.use(cors());
app.use(express.json());
connectDB(process.env.DB_URI);
app.use("/api", allRoutes); // hoặc liệt kê từng route như bạn đã làm

// ✅ Socket logic
io.on("connection", (socket) => {
  console.log("🔌 Client connected:", socket.id);

  socket.on("join", (userId) => {
    console.log(`User ${userId} joined their room`);
    socket.join(userId); // mỗi user có 1 room riêng
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// ✅ Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
