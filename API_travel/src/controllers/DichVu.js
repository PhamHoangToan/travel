// controllers/DichVuController.js
import DichVu from '../model/DichVu';
import mongoose from "mongoose";
import multer from "multer";
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});
const upload = multer({ storage: storage });
export const createDichVu =[ 
    upload.single("hinhAnh"),
    async (req, res) => {
  try {
    const { tenDichVu, moTa, gia, idKhachSan, idPhong } = req.body;
    const  hinhAnh = req.file ? req.file.filename : "";
    const newDichVu = new DichVu({ tenDichVu, moTa, gia, hinhAnh, idKhachSan, idPhong });
    await newDichVu.save();

    res.status(201).json({ success: true, message: 'Thêm dịch vụ thành công!', data: newDichVu });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi thêm dịch vụ', error });
  }
}
];

export const getAllDichVu = async (req, res) => {
  try {
    const dichVus = await DichVu.find()
    .populate('idPhong', 'tenPhong') // Lấy tên phòng từ bảng phòng
      .populate('idKhachSan', 'tenKS');; // Lấy tất cả dịch vụ

    if (!dichVus || dichVus.length === 0) {
      return res.status(404).json({ success: false, message: 'Không có dịch vụ nào' });
    }

    res.status(200).json({ success: true, data: dichVus });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi lấy tất cả dịch vụ', error });
  }
};


export const getDichVuByKhachSan = async (req, res) => {
  try {
    const { idKhachSan } = req.params;
    const dichVus = await DichVu.find({ idKhachSan, isLocked: false });

    res.status(200).json({ success: true, data: dichVus });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi lấy dịch vụ', error });
  }
};

export const getDichVuByPhong = async (req, res) => {
  try {
    const { idPhong } = req.params;
    const dichVus = await DichVu.find({ idPhong, isLocked: false });

    res.status(200).json({ success: true, data: dichVus });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi lấy dịch vụ', error });
  }
};


export const updateDichVu = async (req, res) => {
   
  try {
    const { id } = req.params;
    const updated = await DichVu.findByIdAndUpdate(id, req.body, { new: true });
    const hinhAnh = req.file ? req.file.filename : undefined;
  
    if (!updated) return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ!' });

    res.status(200).json({ success: true, message: 'Cập nhật thành công', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi cập nhật dịch vụ', error });
  }
};

export const deleteDichVu = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await DichVu.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ!' });
    }

    res.status(200).json({ success: true, message: 'Đã khóa dịch vụ thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khóa dịch vụ', error: error.message });
  }
};

export const toggleDichVuLockStatus = async (req, res) => {
  const { id } = req.params;
  const { isLocked } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "ID không hợp lệ" });
  }

  try {
    const updated = await DichVu.findByIdAndUpdate(
      id,
      { isLocked },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Dịch vụ không tồn tại." });
    }

    res.json({
      message: `Dịch vụ đã được ${isLocked ? "khóa" : "mở khóa"}.`,
      data: updated,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};