import mongoose from "mongoose";

const DonDatPhongSchema = new mongoose.Schema(
  {
    IdDdp: {
      type: String,
      required: true,
      unique: true,
    },
    orderId: {
      type: String,
      required: false,
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "KhachHang",
      required: true,
    },
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "KhachSan",
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Phong",
      required: true,
    },
    roomType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LoaiPhong",
      required: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalPrice: { type: Number, required: true },
    paymentMethod: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    ngayDuyet: { type: Date },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "expired"],
      default: "unpaid",
    },
    paymentDeadline: {
      type: Date,
    },

    ghiChu: { type: String },
    services: [
      {
        id: { type: String },
        tenDichVu: { type: String },
        gia: { type: Number },
      },
    ],
    chuthich: { type: String, default: "" },
    isRefunded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

let DonDatPhong;
try {
  DonDatPhong = mongoose.model("DonDatPhong");
} catch (error) {
  DonDatPhong = mongoose.model("DonDatPhong", DonDatPhongSchema);
}

export default DonDatPhong;
