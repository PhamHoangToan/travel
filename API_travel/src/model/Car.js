import mongoose from "mongoose";

const CarSchema = new mongoose.Schema({
  tenXe: { type: String, required: true },
  loaiXe: { type: String, required: true },      
  hinhAnh: { type: String, required: true },
  soChoNgoi: { type: Number, required: true },
  hanhLy: { type: Number, required: true },
  giaTheoNgay: { type: Number, required: true },
  
  thoiLuongGio: { type: Number, required: true },
  coTaiXe: { type: Boolean, required: true, default: true },
  diaDiemDon: { type: String, required: true },
  ngayBatDau: { type: Date, required: true },
  ngayKetThuc: { type: Date, required: true }  ,  
  donViVanChuyenId: { type: mongoose.Schema.Types.ObjectId, ref: "DonViVanChuyen" },  
  isLocked: { type: Boolean, default: false }
}, { timestamps: true });


const Car = mongoose.models.Car || mongoose.model("Car", CarSchema);
export default Car;
