import PhuongTien from '../model/PhuongTien.js';

export const createPhuongTien = async (req, res) => {
  try {
    const phuongTien = new PhuongTien(req.body);
    await phuongTien.save();
    res.status(201).json(phuongTien);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getAllPhuongTien = async (req, res) => {
  try {
    const data = await PhuongTien.find().populate('donViVanChuyenId', 'companyName email');
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getPhuongTienById = async (req, res) => {
  try {
    const data = await PhuongTien.findById(req.params.id).populate('donViVanChuyenId', 'companyName email');
    if (!data) return res.status(404).json({ error: 'Not found' });
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updatePhuongTien = async (req, res) => {
  try {
    const updated = await PhuongTien.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deletePhuongTien = async (req, res) => {
  try {
    const deleted = await PhuongTien.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getPhuongTienByDonViVanChuyen = async (req, res) => {
  try {
    const data = await PhuongTien.find({ donViVanChuyenId: req.params.donViId });
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updatePhuongTienTrangThai = async (req, res) => {
  try {
    const { trangThai } = req.body;
    const data = await PhuongTien.findByIdAndUpdate(req.params.id, { trangThai }, { new: true });
    if (!data) return res.status(404).json({ error: 'Not found' });
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
