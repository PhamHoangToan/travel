import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const DonViVanChuyenSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  matKhau: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'transportAgency'
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive'],
    default: 'Active'
  },
  isFirstLogin: {
    type: Boolean,
    default: true
  },
      thoiGianHopDongBatDau: { type: Date, required: false },
  thoiGianHopDongKetThuc: { type: Date, required: false },
  isLocked: { type: Boolean, default: false },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// 🔐 Mã hóa mật khẩu trước khi lưu
DonViVanChuyenSchema.pre('save', async function (next) {
  if (!this.isModified('matKhau')) return next();
  this.matKhau = await bcrypt.hash(this.matKhau, 10);
  next();
});

// 🔐 So sánh mật khẩu khi đăng nhập
DonViVanChuyenSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.matKhau);
};

const DonViVanChuyen = mongoose.models.DonViVanChuyen || mongoose.model('DonViVanChuyen', DonViVanChuyenSchema);


export default DonViVanChuyen;
