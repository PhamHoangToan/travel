// models/Tour.js
import mongoose from 'mongoose';
const TourSchema = new mongoose.Schema({
  tourName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  image: String, 
  price: {
    type: Number,
    required: true,
    min: 0
  },
  duration: {
    type: Number, // số ngày
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date
  },
  departureLocation: {
    type: String,
    required: true
  },
  availableSlots: {
    type: Number,
    required: true
  },
  transportCompanyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DonViVanChuyen',
    required: true
  },
  scheduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LichTrinh'
  },
  destinationIds: [{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'DiaDiemDuLich'
}],

  guideName: String,
  status: {
    type: String,
    enum: ['Available', 'Full', 'Cancelled'],
    default: 'Available'
  },
  isLocked: { type: Boolean, default: false },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});


const Tour = mongoose.models.Tour || mongoose.model('Tour', TourSchema);
export default Tour;
