const mongoose = require('mongoose');

const adminUserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
}, { timestamps: true });

module.exports = mongoose.model('AdminUser', adminUserSchema);
