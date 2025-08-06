import mongoose from 'mongoose';

const ChiPhiSchema = new mongoose.Schema({
  tourId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tour',
    required: true
  },
  description: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['Active', 'Locked'],
    default: 'Active'
  },
  loaiChiPhi: {
    type: String,
    enum: ['Vận chuyển', 'Ăn uống', 'Vé tham quan', 'Lưu trú', 'Hướng dẫn viên', 'Khác'],
    default: 'Khác'
  },
  ngayApDung: {
    type: Date
  },
  ghiChu: {
    type: String
  },
  isLocked: { type: Boolean, default: false },
  createdAt: {
    type: Date,
    default: Date.now
  }
});
const ChiPhi =mongoose.model('ChiPhi', ChiPhiSchema);

export default ChiPhi;

