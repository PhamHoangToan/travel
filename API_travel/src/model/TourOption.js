// models/TourOption.js
import mongoose from 'mongoose';

const TourOptionSchema = new mongoose.Schema({
  tourId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tour',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: true
});

const TourOption = mongoose.model('TourOption', TourOptionSchema);
export default TourOption;
