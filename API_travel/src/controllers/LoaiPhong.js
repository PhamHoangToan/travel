import LoaiPhong from "../model/Loaiphong.js";
import mongoose from "mongoose";

// Lấy tất cả loại phòng
export const getAllLoaiPhong = async (req, res) => {
  try {
    const data = await LoaiPhong.find();
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy loại phòng theo ID
export const getLoaiPhongById = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    const data = await LoaiPhong.findById(id);
    if (!data) return res.status(404).json({ message: "LoaiPhong not found." });

    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Thêm loại phòng
export const addLoaiPhong = async (req, res) => {
  const { idLp, tenLp, soLuong } = req.body;

  if (!idLp || !tenLp || soLuong === undefined) {
    return res.status(400).json({ message: "All fields are required." });
  }

  try {
    const newLoaiPhong = new LoaiPhong({ idLp, tenLp, soLuong });
    await newLoaiPhong.save();
    res.status(201).json(newLoaiPhong);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Cập nhật loại phòng
export const updateLoaiPhong = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    const updated = await LoaiPhong.findByIdAndUpdate(id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "LoaiPhong not found." });

    res.status(200).json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Xóa loại phòng
export const deleteLoaiPhong = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    const deleted = await LoaiPhong.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "LoaiPhong not found." });

    res.status(200).json({ message: "LoaiPhong deleted successfully." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
