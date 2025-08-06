import mongoose from 'mongoose';
import KhuyenMai from '../model/khuyenMai';

// Tạo khuyến mãi mới
export const themKhuyenMai = async (req, res) => {
  console.log("Data front end:"+ req.body);
  console.log("Decoded user from token:", req.user);

  try {
 
    const {
      tenKhuyenMai,
      moTa,
      phanTramGiam,
      soLuong,
      ngayBatDau,
      ngayKetThuc,
      dieuKienApDung,
      trangThai
    } = req.body;

    // Lấy vai trò từ token (hoặc session)
    const creatorType = req.user?.role; // giả sử bạn gán trong middleware authenticateToken

    if (!creatorType || !['admin', 'hotelOwner', 'yachtOwner'].includes(creatorType)) {
      return res.status(400).json({ error: 'Vai trò không hợp lệ' });
    }

    if (!tenKhuyenMai || !phanTramGiam || !soLuong || !ngayBatDau || !ngayKetThuc) {
      return res.status(400).json({ error: 'Thiếu trường bắt buộc' });
    }

    if (phanTramGiam < 0 || phanTramGiam > 100) {
      return res.status(400).json({ error: 'Phần trăm giảm không hợp lệ' });
    }

    if (soLuong < 0 || !Number.isInteger(soLuong)) {
      return res.status(400).json({ error: 'Số lượng không hợp lệ' });
    }

    if (new Date(ngayBatDau) >= new Date(ngayKetThuc)) {
      return res.status(400).json({ error: 'Ngày bắt đầu phải trước ngày kết thúc' });
    }

    const khuyenMai = new KhuyenMai({
      tenKhuyenMai,
      moTa,
      phanTramGiam,
      soLuong,
      ngayBatDau,
      ngayKetThuc,
      dieuKienApDung,
      trangThai: trangThai || 'hoạt động',
      creatorType,
    });

    const savedKhuyenMai = await khuyenMai.save();

    return res.status(201).json({
      message: 'Thêm khuyến mãi thành công',
      data: savedKhuyenMai,
    });
  } catch (err) {
    console.error('Lỗi khi thêm khuyến mãi:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Lấy tất cả khuyến mãi
export const layTatCaKhuyenMai = async (req, res) => {
  try {
    const dsKhuyenMai = await KhuyenMai.find().lean();
    return res.status(200).json(dsKhuyenMai);
  } catch (err) {
    console.error('Lỗi khi lấy danh sách khuyến mãi:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Lấy khuyến mãi theo creatorType là admin
export const layKhuyenMaiAdmin = async (req, res) => {
  try {
    const dsKhuyenMai = await KhuyenMai.find({ creatorType: 'admin' }).lean();
    return res.status(200).json(dsKhuyenMai);
  } catch (err) {
    console.error('Lỗi khi lấy danh sách khuyến mãi admin:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Lấy chi tiết khuyến mãi theo ID
export const layKhuyenMaiTheoId = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID khuyến mãi không hợp lệ' });
    }

    const khuyenMai = await KhuyenMai.findById(id).lean();
    if (!khuyenMai) {
      return res.status(404).json({ error: 'Không tìm thấy khuyến mãi' });
    }
    return res.status(200).json(khuyenMai);
  } catch (err) {
    console.error('Lỗi khi lấy chi tiết khuyến mãi:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Cập nhật khuyến mãi
export const capNhatKhuyenMai = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID khuyến mãi không hợp lệ' });
    }

    const { phanTramGiam, soluong, ngayBatDau, ngayKetThuc, creatorType } = req.body;

    // Kiểm tra phần trăm giảm nếu được cung cấp
    if (phanTramGiam !== undefined && (phanTramGiam < 0 || phanTramGiam > 100)) {
      return res.status(400).json({ error: 'Phần trăm giảm phải nằm trong khoảng từ 0 đến 100' });
    }

    // Kiểm tra số lượng nếu được cung cấp
    if (soluong !== undefined && (soluong < 0 || !Number.isInteger(soluong))) {
      return res.status(400).json({ error: 'Số lượng phải là số nguyên không âm' });
    }

    // Kiểm tra ngày nếu được cung cấp
    if (ngayBatDau && ngayKetThuc && new Date(ngayBatDau) >= new Date(ngayKetThuc)) {
      return res.status(400).json({ error: 'Ngày bắt đầu phải trước ngày kết thúc' });
    }

    // Kiểm tra creatorType nếu được cung cấp
    if (creatorType && !['admin', 'hotelOwner', 'yachtOwner'].includes(creatorType)) {
      return res.status(400).json({ error: 'creatorType phải là admin, hotelOwner hoặc yachtOwner' });
    }

    const khuyenMai = await KhuyenMai.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!khuyenMai) {
      return res.status(404).json({ error: 'Không tìm thấy khuyến mãi để cập nhật' });
    }

    return res.status(200).json({
      message: 'Cập nhật khuyến mãi thành công',
      data: khuyenMai,
    });
  } catch (err) {
    console.error('Lỗi khi cập nhật khuyến mãi:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Xóa khuyến mãi
export const xoaKhuyenMai = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'ID khuyến mãi không hợp lệ' });
    }

    const khuyenMai = await KhuyenMai.findByIdAndDelete(id);
    if (!

khuyenMai) {
      return res.status(404).json({ error: 'Không tìm thấy khuyến mãi để xóa' });
    }

    return res.status(200).json({ message: 'Xóa khuyến mãi thành công' });
  } catch (err) {
    console.error('Lỗi khi xóa khuyến mãi:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Áp dụng khuyến mãi và trừ số lượng
export const apDungKhuyenMai = async (req, res) => {
  try {
    const { tenKhuyenMai, tongTien } = req.body;

    if (!tenKhuyenMai || tongTien === undefined) {
      return res.status(400).json({ error: 'Vui lòng cung cấp tenKhuyenMai và tongTien' });
    }

    if (tongTien < 0) {
      return res.status(400).json({ error: 'Tổng tiền không được âm' });
    }

    const khuyenMai = await KhuyenMai.findOne({ tenKhuyenMai });
    if (!khuyenMai) {
      return res.status(404).json({ error: 'Không tìm thấy khuyến mãi' });
    }

    const now = new Date();
    if (
      khuyenMai.ngayBatDau > now ||
      khuyenMai.ngayKetThuc < now ||
      khuyenMai.trangThai !== 'hoạt động'
    ) {
      return res.status(400).json({ error: 'Khuyến mãi không còn hiệu lực' });
    }

    if (khuyenMai.soluong <= 0) {
      return res.status(400).json({ error: 'Khuyến mãi đã hết số lượng' });
    }

    if (khuyenMai.dieuKienApDung && khuyenMai.dieuKienApDung.includes('1 triệu') && tongTien < 1000000) {
      return res.status(400).json({ error: 'Đơn hàng không đủ điều kiện áp dụng khuyến mãi (tối thiểu 1 triệu)' });
    }

    khuyenMai.soluong -= 1;
    if (khuyenMai.soluong === 0) {
      khuyenMai.trangThai = 'hết số lượng';
    }

    await khuyenMai.save();

    const giamGia = (khuyenMai.phanTramGiam / 100) * tongTien;
    const tongSauKhiGiam = tongTien - giamGia;

    return res.status(200).json({
      message: 'Áp dụng khuyến mãi thành công',
      tongTienGoc: tongTien,
      giamGia,
      tongSauKhiGiam,
      khuyenMai: {
        _id: khuyenMai._id,
        tenKhuyenMai: khuyenMai.tenKhuyenMai,
        moTa: khuyenMai.moTa,
        phanTramGiam: khuyenMai.phanTramGiam,
        ngayBatDau: khuyenMai.ngayBatDau,
        ngayKetThuc: khuyenMai.ngayKetThuc,
        dieuKienApDung: khuyenMai.dieuKienApDung,
        trangThai: khuyenMai.trangThai,
        soLuong: khuyenMai.soluong,
        creatorType: khuyenMai.creatorType,
      },
    });
  } catch (err) {
    console.error('Lỗi khi áp dụng khuyến mãi:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};
// Lấy khuyến mãi do admin hoặc yachtOwner tạo
export const layKhuyenMaiAdminHoacYachtOwner = async (req, res) => {
  try {
    console.log('Đang lấy khuyến mãi do admin hoặc yachtOwner tạo...');
    const dsKhuyenMai = await KhuyenMai.find({ creatorType: { $in: ['admin', 'yachtOwner'] } }).lean();
    console.log('Số lượng khuyến mãi tìm thấy:', dsKhuyenMai.length);
    return res.status(200).json(dsKhuyenMai);
  } catch (err) {
    console.error('Lỗi khi lấy danh sách khuyến mãi do admin hoặc yachtOwner tạo:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};

// Lấy khuyến mãi do admin hoặc hotelOwner tạo
export const layKhuyenMaiAdminHoacHotelOwner = async (req, res) => {
  try {
    console.log('Đang lấy khuyến mãi do admin hoặc hotelOwner tạo...');
    const dsKhuyenMai = await KhuyenMai.find({ creatorType: { $in: ['admin', 'hotelOwner'] } }).lean();
    console.log('Số lượng khuyến mãi tìm thấy:', dsKhuyenMai.length);
    return res.status(200).json(dsKhuyenMai);
  } catch (err) {
    console.error('Lỗi khi lấy danh sách khuyến mãi do admin hoặc hotelOwner tạo:', err);
    return res.status(500).json({ error: `Lỗi server: ${err.message}` });
  }
};