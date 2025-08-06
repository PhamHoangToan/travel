import mongoose from "mongoose";

const DanhGiaSchema = new mongoose.Schema({
  rating: { type: Number, required: true, min: 1, max: 5 },
  binhLuan: { type: String },
  idKhachHang: { type: mongoose.Schema.Types.ObjectId, ref: "KhachHang", required: true },
 idKhachSan: { type: mongoose.Schema.Types.ObjectId, ref: "KhachSan", required: false },
  idCar: { type: mongoose.Schema.Types.ObjectId, ref: "Car" },
  idCabin: { type: mongoose.Schema.Types.ObjectId, ref: "Cabin" },
  idTour: { type: mongoose.Schema.Types.ObjectId, ref: "Tour" },
  optionId: { type: mongoose.Schema.Types.ObjectId, ref: 'TourOption', required: false },
  idDuThuyen: { type: mongoose.Schema.Types.ObjectId, ref: "DuThuyen" },
  ngayDanhGia: { type: Date, default: Date.now }
}, { timestamps: true });


const DanhGia = mongoose.models.DanhGia || mongoose.model("DanhGia", DanhGiaSchema);
export default DanhGia;
