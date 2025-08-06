import mongoose from "mongoose";

// Schema chi tiết ghế
const SeatSchema = new mongoose.Schema({
  seatNumber: { type: String, required: true },
  isAvailable: { type: Boolean, default: true },
  seatClass: { type: String, default: "Economy" },
  price: { type: Number, default: 0 },
  seatImage: { type: String, default: "" },
}, { _id: false });

// Schema chuyến bay
const FlightSchema = new mongoose.Schema({
  idflight: { type: String, required: true, unique: true },
  airlineName: { type: String, required: true, default: "Unknown Airline" },
  departure: { type: String, required: true, default: "Unknown" },
  destination: { type: String, required: true, default: "Unknown" },
  departureTime: { type: Date, required: true, default: Date.now },
  arrivalTime: { type: Date, default: Date.now },
  seatClass: { type: String, required: true, default: "Economy" },
  seatCount: { type: Number, required: true, default: 0 },
  ticketPrice: { type: Number, required: true, default: 0 },
  flightStatus: { type: String, required: true, default: "Scheduled" },
  image: { type: String, default: "" },

  
  selectedSeat: {
    type: [String],
    default: [],
  },

  
  selectedSeatDetail: {
    type: [SeatSchema],
    default: [],
  },


  seats: {
    type: [SeatSchema],
    default: [],
  },
}, {
  timestamps: true,
});

export default mongoose.models.MayBay || mongoose.model("MayBay", FlightSchema);
