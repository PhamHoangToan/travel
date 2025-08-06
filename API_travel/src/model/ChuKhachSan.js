import mongoose from "mongoose";

const chuKhachSanSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  matKhau: { type: String, required: true },
  hoten: { type: String, required: true },
  cccd: { type: String, required: true },
  ngaySinh: { type: Date, required: true },
  sdt: { type: String, required: true },
  isFirstLogin: { type: Boolean, default: true },
  role: { type: String, enum: ["admin", "hotelOwner"], default: "hotelOwner" },
  thoiGianHopDongBatDau: { type: Date, required: false },
  thoiGianHopDongKetThuc: { type: Date, required: false },
  isLocked: { type: Boolean, default: false }

}, { timestamps: true });

export const ChuKhachSan =
  mongoose.models.ChuKhachSan || mongoose.model("ChuKhachSan", chuKhachSanSchema);
