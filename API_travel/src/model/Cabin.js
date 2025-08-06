// models/Cabin.js
import mongoose from 'mongoose';

const CabinSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  capacity: {
    type: Number,
    required: true,
    min: 1
  },
  status: {
    type: String,
    enum: ['Active', 'Locked', 'Under Maintenance'],
    default: 'Active'
  },
  yachtId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DuThuyen',
    required: true
  },
  amenities: [{
    type: String,
    enum: ['TV', 'AirConditioner', 'Wifi', 'MiniBar', 'Balcony', 'SafeBox', 'HotTub'],
    default: []
  }],
  images: [{
    type: String // URL hoặc tên file ảnh
  }],
  area: {
    type: Number, // Diện tích m²
    min: 0
  },
  floor: {
    type: Number // Tầng của cabin trên du thuyền
  },
  isSmokingAllowed: {
    type: Boolean,
    default: false
  },
  isPetFriendly: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number, // Đánh giá trung bình
    min: 0,
    max: 5,
    default: 0
  },
  numReviews: {
    type: Number, // Số lượt đánh giá
    default: 0
  },
  isLocked: {
  type: Boolean,
  default: false
},

}, {
  timestamps: true
});
const Cabin = mongoose.model('Cabin', CabinSchema);

export default Cabin;

