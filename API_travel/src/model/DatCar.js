import mongoose from 'mongoose';

const DatCarSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KhachHang',
      required: true,
    },
    carId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Car',
      required: true,
    },
    pickupLocation: {
      type: String,
      default: null,
    },
    dropoffLocation: {
      type: String,
      default: null,
    },
    pickupDate: {
      type: Date,
      default: null,
    },
    dropoffDate: {
      type: Date,
      default: null,
    },
    numberOfGuests: {
      type: Number,
      default: null,
      min: 1,
    },
    totalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    originalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    bookingDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid', 'Refunded'],
      default: 'Unpaid',
    },
    specialRequest: {
      type: String,
      default: '',
    },
    promoCode: {
      type: String,
      trim: true,
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['Tiền mặt', 'Chuyển khoản ngân hàng', 'MoMo', 'VNPay'],
      default: null,
    },
  },
  { timestamps: true }
);

const DatCar = mongoose.models.DatCar || mongoose.model('DatCar', DatCarSchema);

export default DatCar;
