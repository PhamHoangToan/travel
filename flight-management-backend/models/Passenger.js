const mongoose = require('mongoose');

const passengerSchema = new mongoose.Schema({
  hoTen: String,
  email: String,
  soDienThoai: String,
  cmndHoacCCCD: String
});

module.exports = mongoose.model('Passenger', passengerSchema);
