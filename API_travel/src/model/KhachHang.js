import mongoose from "mongoose";

const khachHangSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    password: String,
    cccd: String,
    ngaySinh: Date,
    sdt: String,
    avatar: String,
    facebookId: String,
    googleId: { type: String, default: null },
    favoriteRooms: [
  {
    phongId: { type: mongoose.Schema.Types.ObjectId, ref: 'Phong' },
    startDate: { type: Date },
    endDate: { type: Date },
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'DichVuKhachSan' }],
    note: { type: String }
  }
],

    favoriteCabins: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cabin" }],
    favoriteCars: [{ type: mongoose.Schema.Types.ObjectId, ref: "Car" }],
    favoriteFlights: [{ type: mongoose.Schema.Types.ObjectId, ref: "MayBay" }],
    cartTours: [
  {
    tourId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tour' },
    optionId: { type: mongoose.Schema.Types.ObjectId, ref: 'TourOption' },
    quantity: { type: Number, default: 1, min: 1 },
    adultCount: { type: Number, default: 0 },
    childCount: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
  }
],


resetPasswordToken: String,
resetPasswordExpires: Date,
isVerified: { type: Boolean, default: false },
verificationToken: { type: String },

    idDatPhong: { type: mongoose.Schema.Types.ObjectId, ref: "DonDatPhong" },
  },
  { timestamps: true }
);

const KhachHang =
  mongoose.models.KhachHang || mongoose.model("KhachHang", khachHangSchema);
export { KhachHang };
