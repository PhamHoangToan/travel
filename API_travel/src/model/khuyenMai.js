import mongoose from 'mongoose';

const KhuyenMaiSchema = new mongoose.Schema({
  tenKhuyenMai: String,
  moTa: String,
  phanTramGiam: Number,
  soLuong:Number,
  ngayBatDau: Date,
  ngayKetThuc: Date,
  dieuKienApDung: String,
  trangThai: { type: String, default: 'hoạt động' },
  creatorType: { type: String, enum: ['admin', 'hotelOwner', 'yachtOwner'], default: 'admin' }
});


const KhuyenMai = mongoose.models.KhuyenMai || mongoose.model('KhuyenMai', KhuyenMaiSchema);

export default KhuyenMai;

