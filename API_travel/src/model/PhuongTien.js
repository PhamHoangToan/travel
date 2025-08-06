import mongoose from 'mongoose';

const PhuongTienSchema = new mongoose.Schema({
  tenPhuongTien: {
    type: String,
    required: true
  },
  loaiPhuongTien: {
    type: String,
    enum: ['Xe khách', 'Máy bay', 'Tàu thủy', 'Xe máy', 'Khác'],
    required: true
  },
  bienSo: {
    type: String
  },
  soLuongChoNgoi: {
    type: Number,
    required: true
  },
  trangThai: {
    type: String,
    enum: ['Hoạt động', 'Bảo trì', 'Không sử dụng'],
    default: 'Hoạt động'
  },
  hinhAnh: String,
  phuongTienId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'PhuongTien'
},

  donViVanChuyenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DonViVanChuyen',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});


const PhuongTien =mongoose.model('PhuongTien', PhuongTienSchema);

export default PhuongTien;