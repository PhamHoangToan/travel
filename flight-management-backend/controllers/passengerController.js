const Passenger = require('../models/Passenger');

exports.createPassenger = async (req, res) => {
  try {
    const passenger = await Passenger.create(req.body);
    res.status(201).json(passenger);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllPassengers = async (req, res) => {
  try {
    const passengers = await Passenger.find();
    res.json(passengers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPassengerById = async (req, res) => {
  try {
    const passenger = await Passenger.findById(req.params.id);
    if (!passenger) return res.status(404).json({ message: 'Không tìm thấy hành khách' });
    res.json(passenger);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updatePassenger = async (req, res) => {
  try {
    const passenger = await Passenger.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(passenger);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deletePassenger = async (req, res) => {
  try {
    await Passenger.findByIdAndDelete(req.params.id);
    res.json({ message: 'Đã xoá hành khách' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
