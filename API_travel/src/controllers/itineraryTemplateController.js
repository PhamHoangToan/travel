import ItineraryTemplate from '../model/ItineraryTemplate.js';
import mongoose from 'mongoose';

// Tạo mới template
export const createItineraryTemplate = async (req, res) => {
  try {
    const payload = req.body;
    const template = new ItineraryTemplate(payload);
    const saved = await template.save();
    return res.status(201).json({ success: true, data: saved });
  } catch (err) {
    console.error('❌ createItineraryTemplate error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Lấy tất cả
export const getAllItineraryTemplates = async (req, res) => {
  try {
    const list = await ItineraryTemplate.find()
      .populate('diaDiem', 'tenDiaDiem')
      .populate('lichTrinhTheoNgay.hoatDong.diaDiemLienQuan', 'tenDiaDiem');
    return res.json({ success: true, data: list });
  } catch (err) {
    console.error('❌ getAllItineraryTemplates error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Lấy theo ID
export const getItineraryTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    const doc = await ItineraryTemplate.findById(id)
      .populate('diaDiem', 'tenDiaDiem')
      .populate('lichTrinhTheoNgay.hoatDong.diaDiemLienQuan', 'tenDiaDiem');
    if (!doc) return res.status(404).json({ success: false, message: 'Không tìm thấy' });
    return res.json({ success: true, data: doc });
  } catch (err) {
    console.error('❌ getItineraryTemplateById error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Cập nhật
export const updateItineraryTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    const updated = await ItineraryTemplate.findByIdAndUpdate(id, payload, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Không tìm thấy để cập nhật' });
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error('❌ updateItineraryTemplate error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Xóa
export const deleteItineraryTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    const deleted = await ItineraryTemplate.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Không tìm thấy để xóa' });
    return res.json({ success: true, message: 'Xóa thành công' });
  } catch (err) {
    console.error('❌ deleteItineraryTemplate error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
