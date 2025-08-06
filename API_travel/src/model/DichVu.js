import mongoose from 'mongoose';

const DichVuKhachSanSchema = new mongoose.Schema({
  tenDichVu: {
    type: String,
    required: true,
  },
  moTa: {
    type: String,
    default: '',
  },
  gia: {
    type: Number,
    required: true,
    min: 0,
  },
  idKhachSan: { type: mongoose.Schema.Types.ObjectId, ref: 'KhachSan' },
  idPhong: { type: mongoose.Schema.Types.ObjectId, ref: 'Phong' }, 
  hinhAnh: {
    type: String, 
    default: '',
  },
  trangThai: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  },
  isLocked: { type: Boolean, default: false }
}, { timestamps: true });

const DichVuKhachSan = mongoose.model('DichVuKhachSan', DichVuKhachSanSchema);

export default DichVuKhachSan;
