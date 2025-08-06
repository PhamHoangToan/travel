import mongoose from "mongoose";
import TinTuc from "../model/Tintuc.js";

// Lấy tất cả tin tức
export const getAllTinTuc = async (req, res) => {
  try {
    const tinTucs = await TinTuc.find().sort({ createdAt: -1 });
    res.status(200).json({ tinTucs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lấy tin tức theo ID
export const getTinTucById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID không hợp lệ." });
    }

    const tinTuc = await TinTuc.findById(id);
    if (!tinTuc) {
      return res.status(404).json({ message: "Không tìm thấy tin tức." });
    }

    res.status(200).json({ tinTuc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Thêm tin tức mới
export const addTinTuc = async (req, res) => {
  try {
    const { tieuDe, noiDung, loaiTin, tacGia } = req.body;

    if (!tieuDe || !noiDung) {
      return res.status(400).json({ message: "Thiếu tiêu đề hoặc nội dung." });
    }

    let hinhAnh = '';
    if (req.file) {
      hinhAnh = `/uploads/${req.file.filename}`;
    }

    const newTinTuc = new TinTuc({
      tieuDe,
      noiDung,
      loaiTin,
      tacGia,
      hinhAnh,
    });

    await newTinTuc.save();
    res.status(201).json({ tinTuc: newTinTuc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Cập nhật tin tức
export const updateTinTuc = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID không hợp lệ." });
    }

    let updateData = { ...req.body };

    if (req.file) {
      updateData.hinhAnh = `/uploads/${req.file.filename}`;
    }

    const updated = await TinTuc.findByIdAndUpdate(id, updateData, { new: true });

    if (!updated) {
      return res.status(404).json({ message: "Tin tức không tồn tại." });
    }

    res.status(200).json({ tinTuc: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Xoá tin tức
export const deleteTinTuc = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID không hợp lệ." });
    }

    const deleted = await TinTuc.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Tin tức không tồn tại." });
    }

    res.status(200).json({ message: "Xoá tin tức thành công." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Tìm theo tiêu đề
export const getTinTucByTieuDe = async (req, res) => {
  try {
    const { tieuDe } = req.params;
    const tinTuc = await TinTuc.findOne({ tieuDe: new RegExp(tieuDe, "i") });

    if (!tinTuc) {
      return res.status(404).json({ message: "Không tìm thấy tin tức." });
    }

    res.status(200).json({ tinTuc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
