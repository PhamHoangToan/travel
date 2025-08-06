// models/LichTrinh.js
import mongoose from 'mongoose';

const LichTrinhSchema = new mongoose.Schema({
  cabinId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cabin',
    required: true
  },
  yachtId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DuThuyen',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: String,
  departurePort: {
    type: String,
    required: true
  },
  destinationPort: {
    type: String,
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Scheduled', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Scheduled'
  },
  pricePerPerson: {
    type: Number,
    required: true,
    min: 0
  },
  maxGuests: {
    type: Number,
    min: 1
  },
  isLocked: { type: Boolean, default: false }

}, {
  timestamps: true
});


const LichTrinh =mongoose.model('LichTrinh', LichTrinhSchema);

export default LichTrinh;