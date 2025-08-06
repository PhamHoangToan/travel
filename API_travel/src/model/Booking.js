import mongoose from 'mongoose';

const BookingSchema = new mongoose.Schema({
  userEmail: {
    type: String,
  },
  flightId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "MayBay",
    required: true,
  },
  passengers: [
    {
      name: String,
      email: String,
      cccd: String,
      ngaySinh: Date,
    },
  ],
  totalPrice: {
    type: Number,
    required: true,
  },
  bookingDetailsId: {
    type: String,
    required: true,
  },
  bookingDate: {
    type: Date,
    default: Date.now,
  },
  
 
});

const Booking = mongoose.model('Booking', BookingSchema);

export default Booking;
