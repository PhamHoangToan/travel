const mongoose = require('mongoose');

const flightSchema = new mongoose.Schema({
  maChuyenBay: String,
  hangHangKhong: String,
  diemDi: String,
  diemDen: String,
  ngayGioKhoiHanh: Date,
  thoiGianBay: Number,
  tongSoGhe: Number,
  soGheConLai: Number,
  flightImage:String, 
  giaVe: Number,
  trangThai: String,
  return: { type: Boolean, default: false },
  seats: [ // Thêm trường seats
    {
      seatNumber: String,  // Ví dụ: "A1", "B3"
      isAvailable: Boolean, // Ghế có còn trống hay không
      seatClass: String,    // Ví dụ: "Economy", "Business"
      price: Number    ,
      seatImage: String    // Giá vé cho ghế này
    }
  ]
}, { timestamps: true });


const Flight = mongoose.model('Flight', flightSchema);
module.exports = Flight;
