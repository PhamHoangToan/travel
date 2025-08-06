// controllers/DiaDiemDuLichController.js
import DiaDiemDuLich from '../model/DiaDiemDuLich.js';
import path from 'path';
import fs from 'fs';

export const createDestination = async (req, res) => {
  try {
    const {
      tenDiaDiem,
      moTa,
      kinhDo,
      viDo,
      loaiDiaDiem,
      trangThai,
      thanhPhoId
    } = req.body;

    if (!tenDiaDiem || !thanhPhoId) {
      return res.status(400).json({ message: 'Thiếu tên địa điểm hoặc ID thành phố' });
    }

    // Lấy danh sách tên file hình ảnh
    const hinhAnh = req.files?.map(file => file.filename) || [];

    const newDestination = new DiaDiemDuLich({
      tenDiaDiem,
      moTa,
      hinhAnh,
      kinhDo,
      viDo,
      loaiDiaDiem,
      trangThai,
      thanhPhoId
    });

    await newDestination.save();
    res.status(201).json(newDestination);
  } catch (error) {
    console.error('Lỗi khi tạo địa điểm du lịch:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
};




export const getAllDiaDiemDuLich = async (req, res) => {
  try {
    const diaDiems = await DiaDiemDuLich.find().populate('thanhPhoId');
    res.status(200).json(diaDiems);
  } catch (error) {
    console.error("Lỗi khi lấy địa điểm du lịch:", error);
    res.status(500).json({ message: 'Lỗi server khi lấy danh sách địa điểm du lịch.' });
  }
};

export const updateDestination = async (req, res) => {
  try {
    const { id } = req.params;

    
    const {
      tenDiaDiem,
      moTa,
      kinhDo,
      viDo,
      loaiDiaDiem,
      trangThai,
      thanhPhoId,
    } = req.body;
    let hinhAnh = [];
    if (req.files && req.files.length > 0) {
      hinhAnh = req.files.map(file => file.filename); // Lưu tên file ảnh
    }
    const updatedFields = {
      tenDiaDiem,
      moTa,
      kinhDo,
      viDo,
      loaiDiaDiem,
      trangThai,
      thanhPhoId,
    };
    if (hinhAnh.length > 0) {
      updatedFields.hinhAnh = hinhAnh;
    }

    const updatedDestination = await DiaDiemDuLich.findByIdAndUpdate(
      id,
      { $set: updatedFields },
      { new: true }
    );

    if (!updatedDestination) {
      return res.status(404).json({ message: 'Không tìm thấy địa điểm du lịch.' });
    }

    res.status(200).json({
      message: 'Cập nhật địa điểm du lịch thành công.',
      data: updatedDestination,
    });
  } catch (error) {
    console.error('Lỗi cập nhật địa điểm:', error);
    res.status(500).json({ message: 'Đã xảy ra lỗi khi cập nhật địa điểm du lịch.' });
  }
};


export const deleteDestination = async (req, res) => {
  try {
    const { id } = req.params;
    const destination = await DiaDiemDuLich.findById(id);

    if (!destination) {
      return res.status(404).json({ message: 'Không tìm thấy địa điểm du lịch.' });
    }
    if (destination.hinhAnh && destination.hinhAnh.length > 0) {
      destination.hinhAnh.forEach((fileName) => {
        const filePath = path.join('uploads', fileName);
        fs.unlink(filePath, (err) => {
          if (err) {
            console.warn(`Không thể xóa ảnh: ${fileName} –`, err.message);
          }
        });
      });
    }
    await DiaDiemDuLich.findByIdAndDelete(id);

    res.status(200).json({ message: 'Xóa địa điểm du lịch thành công.' });
  } catch (error) {
    console.error('Lỗi khi xóa địa điểm:', error);
    res.status(500).json({ message: 'Đã xảy ra lỗi khi xóa địa điểm du lịch.' });
  }
};
