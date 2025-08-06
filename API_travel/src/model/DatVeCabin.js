import mongoose from 'mongoose';

const DatVeCabinSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KhachHang',
      required: true,
    },
    cabinId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cabin',
      required: true,
    },
    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LichTrinh',
      required: true,
    },
    numberOfGuests: {
      type: Number,
      required: true,
      min: 1,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    discountPercentage: {
      type: Number,
      required: true,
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
    specialRequest: String,
    promoCode: {
      type: String,
      trim: true,
      default: null,
    },
    rejectionReason: {
  type: String,
  default: '',
},

    paymentMethod: {
      type: String,
      enum: ['Tiền mặt', 'Chuyển khoản ngân hàng', 'MoMo', 'VNPay'],
      default: null,
    },
  },
  
  { timestamps: true }
);

const DatVeCabin = mongoose.models.DatVeCabin || mongoose.model('DatVeCabin', DatVeCabinSchema);

export default DatVeCabin;
