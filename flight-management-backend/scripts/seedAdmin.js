const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const AdminUser = require('../models/AdminUser');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI);

const seedAdmin = async () => {
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = new AdminUser({
    email: 'admin@gmail.com',
    password: hashedPassword,
    role: 'admin'
  });

  await admin.save();
  console.log('✅ Admin đã được thêm');
  mongoose.disconnect();
};

seedAdmin();
