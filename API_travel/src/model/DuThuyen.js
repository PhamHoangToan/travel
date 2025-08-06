import mongoose from "mongoose";

const DuThuyenSchema = new mongoose.Schema({
  tenDuThuyen: String,
  diemDi: { type: String, required: true },
    diemDen: { type: String, required: true },
    thoiGianKhoiHanh: { type: Date, required: true },
  moTa: String,
  trangThai: String,
  hinhAnh: [String],
  gia: Number,
  soCabin: Number,
  soSao: Number,
  tienNghi: [String],
  chuDuThuyenId: { type: mongoose.Schema.Types.ObjectId, ref: "ChuDuThuyen" },
  ngayTao: Date,
  isLocked: {
  type: Boolean,
  default: false,
}

});

export const DuThuyen = mongoose.model("DuThuyen", DuThuyenSchema);
