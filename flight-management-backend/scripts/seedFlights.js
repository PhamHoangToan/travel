const mongoose = require('mongoose');
const Flight = require('../models/Flight');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI);

const seedFlights = async () => {
  const flights = [
    {
      maChuyenBay: 'VN123',
      hangHangKhong: 'Vietnam Airlines',
      diemDi: 'SGN',
      diemDen: 'HAN',
      ngayGioKhoiHanh: new Date('2025-05-01T08:00:00'),
      thoiGianBay: 120,
      tongSoGhe: 180,
      soGheConLai: 180,
      giaVe: 1500000,
      trangThai: 'Chưa khởi hành'
    },
    {
      maChuyenBay: 'VJ456',
      hangHangKhong: 'Vietjet Air',
      diemDi: 'DAD',
      diemDen: 'SGN',
      ngayGioKhoiHanh: new Date('2025-05-03T14:00:00'),
      thoiGianBay: 120,
      tongSoGhe: 160,
      soGheConLai: 160,
      giaVe: 1200000,
      trangThai: 'Chưa khởi hành'
    }
  ];

  await Flight.insertMany(flights);
  console.log('✅ Đã thêm chuyến bay');
  mongoose.disconnect();
};

seedFlights();
