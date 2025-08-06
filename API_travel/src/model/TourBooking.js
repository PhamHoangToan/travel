import mongoose from 'mongoose';

const TourBookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KhachHang',
      required: true,
    },
    tourId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tour',
      required: true,
    },
    optionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TourOption',
      required: true,
    },
    adultCount: {
      type: Number,
      required: true,
      min: 0,
    },
    childCount: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'],
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid', 'Refunded'],
      default: 'Unpaid',
    },
    paymentMethod: {
      type: String,
      enum: ['MoMo', 'ZaloPay', 'VNPay', 'Tiền mặt'],
      default: null,
    },
    bookingDate: {
      type: Date,
      default: Date.now,
    },
    specialRequest: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const TourBooking =
  mongoose.models.TourBooking || mongoose.model('TourBooking', TourBookingSchema);

export default TourBooking;
