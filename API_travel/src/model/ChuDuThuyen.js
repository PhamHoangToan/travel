import mongoose from "mongoose";

const chuDuThuyenSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phoneNumber: { type: String, required: true },
    address: { type: String, required: true },
    matKhau: { type: String, required: true },
     isFirstLogin: { type: Boolean, default: true },
    duThuyenSoHuu: [{ type: mongoose.Schema.Types.ObjectId, ref: "DuThuyen" }],
    role: { type: String, enum: ["admin", "yachtOwner"], default: "yachtOwner" },
    thoiGianHopDongBatDau: { type: Date, required: false },
  thoiGianHopDongKetThuc: { type: Date, required: false },
  isLocked: { type: Boolean, default: false }
}, { timestamps: true });



export const ChuDuThuyen = mongoose.models.ChuDuThuyen || mongoose.model("ChuDuThuyen", chuDuThuyenSchema);