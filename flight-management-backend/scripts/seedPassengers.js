const mongoose = require('mongoose');
const Passenger = require('../models/Passenger');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI);

const seedPassengers = async () => {
  const passengers = [
    {
      hoTen: 'Nguyễn Văn A',
      email: 'vana@gamil.com',
      soDienThoai: '0909123456',
      cmnd: '123456789'
    },
    {
      hoTen: 'Trần Thị B',
      email: 'thib@gmail.com',
      soDienThoai: '0912345678',
      cmnd: '987654321'
    }
  ];

  await Passenger.insertMany(passengers);
  console.log('✅ Đã thêm hành khách');
  mongoose.disconnect();
};

seedPassengers();
