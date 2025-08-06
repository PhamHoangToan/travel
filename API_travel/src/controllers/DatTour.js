import DatTour from '../model/DatTour.js';
import sendEmail from "../utils/sendEmail.js";
export const createDatTour = async (req, res) => {
  try {
    const datTour = await DatTour.create(req.body);
    res.status(201).json(datTour);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getAllDatTours = async (req, res) => {
  try {
    const datTours = await DatTour.find().populate('tourId').populate('userId');
    res.json(datTours);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getDatTourById = async (req, res) => {
  try {
    const datTour = await DatTour.findById(req.params.id).populate('tourId').populate('userId');
    if (!datTour) return res.status(404).json({ error: 'Không tìm thấy đơn đặt tour' });
    res.json(datTour);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateDatTour = async (req, res) => {
  try {
    const datTour = await DatTour.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!datTour) return res.status(404).json({ error: 'Không tìm thấy đơn đặt tour' });
    res.json(datTour);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteDatTour = async (req, res) => {
  try {
    const datTour = await DatTour.findByIdAndDelete(req.params.id);
    if (!datTour) return res.status(404).json({ error: 'Không tìm thấy đơn đặt tour' });
    res.json({ message: 'Xóa thành công' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getDatToursByUserId = async (req, res) => {
  try {
    const datTours = await DatTour.find({ userId: req.params.userId }).populate('tourId');
    res.json(datTours);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateTrangThaiThanhToan = async (req, res) => {
  try {
    const datTour = await DatTour.findByIdAndUpdate(req.params.id, { trangThaiThanhToan: req.body.trangThaiThanhToan }, { new: true });
    if (!datTour) return res.status(404).json({ error: 'Không tìm thấy đơn đặt tour' });
    res.json(datTour);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
export const getTongDoanhThu = async (req, res) => {
  try {
    const result = await DatTour.aggregate([
      { $match: { trangThaiThanhToan: 'Đã thanh toán' } },
      { $group: { _id: null, tongDoanhThu: { $sum: '$tongTien' } } }
    ]);
    const tongDoanhThu = result[0]?.tongDoanhThu || 0;
    res.json({ tongDoanhThu });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
export const getDatToursByDateRange = async (req, res) => {
  try {
    const { from, to } = req.query;
    const datTours = await DatTour.find({
      ngayDat: {
        $gte: new Date(from),
        $lte: new Date(to)
      }
    }).populate('tourId').populate('userId');
    res.json(datTours);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
export const getMostBookedTours = async (req, res) => {
  try {
    const result = await DatTour.aggregate([
      { $group: { _id: '$tourId', soLuongDat: { $sum: 1 } } },
      { $sort: { soLuongDat: -1 } },
      { $limit: 5 }
    ]);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
export const getTotalParticipantsByTour = async (req, res) => {
  try {
    const result = await DatTour.aggregate([
      { $group: {
          _id: '$tourId',
          tongNguoiLon: { $sum: '$soLuongNguoiLon' },
          tongTreEm: { $sum: '$soLuongTreEm' }
      }},
      {
        $project: {
          tourId: '$_id',
          tongNguoi: { $add: ['$tongNguoiLon', '$tongTreEm'] }
        }
      }
    ]);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
export const duyetDatTour = async (req, res) => {
  try {
    const { id } = req.params;

    const datTour = await DatTour.findById(id).populate('userId');
    if (!datTour) {
      return res.status(404).json({ error: 'Không tìm thấy đơn đặt tour' });
    }

    if (datTour.trangThaiThanhToan !== 'Chưa thanh toán') {
      return res.status(400).json({ error: 'Chỉ có thể duyệt đơn chưa thanh toán' });
    }

    datTour.trangThaiThanhToan = 'Đã thanh toán';
    await datTour.save();

    const khachHang = datTour.userId;
    if (khachHang?.email) {
      const subject = 'Xác nhận thanh toán đơn đặt tour';
      const html = `
        <h3>Xin chào ${khachHang.name || 'Quý khách'},</h3>
        <p>Đơn đặt tour của bạn đã được duyệt và xác nhận thanh toán thành công.</p>
        <ul>
          <li><strong>Ngày đặt:</strong> ${new Date(datTour.ngayDat).toLocaleDateString()}</li>
          <li><strong>Phương thức thanh toán:</strong> ${datTour.phuongThucThanhToan}</li>
          <li><strong>Tổng tiền:</strong> ${datTour.tongTien.toLocaleString()} VND</li>
        </ul>
        <p>Chúng tôi sẽ liên hệ sớm để xác nhận thông tin chi tiết tour. Cảm ơn bạn đã sử dụng dịch vụ!</p>
      `;

      console.log(`Đang gửi email tới: ${khachHang.email}`);
      try {
        await sendEmail(khachHang.email, subject, html);
        console.log(`Gửi email thành công tới: ${khachHang.email}`);
      } catch (emailError) {
        console.error(`Lỗi khi gửi email tới ${khachHang.email}:`, emailError);
      }
    } else {
      console.warn('Không có địa chỉ email để gửi.');
    }

    res.json({ message: 'Duyệt đơn đặt tour thành công', datTour });
  } catch (error) {
    console.error('Lỗi duyệt đơn tour:', error);
    res.status(500).json({ error: error.message });
  }
};

export const tuChoiDatTour = async (req, res) => {
  try {
    const { id } = req.params;
    const { lyDoTuChoi } = req.body;

    if (!lyDoTuChoi || lyDoTuChoi.trim() === '') {
      return res.status(400).json({ error: 'Vui lòng nhập lý do từ chối' });
    }

    const datTour = await DatTour.findById(id).populate('userId');
    if (!datTour) {
      return res.status(404).json({ error: 'Không tìm thấy đơn đặt tour' });
    }

    if (datTour.trangThaiThanhToan === 'Đã hủy') {
      return res.status(400).json({ error: 'Đơn đã bị hủy trước đó' });
    }

    datTour.trangThaiThanhToan = 'Đã hủy';
    datTour.ghiChu = lyDoTuChoi;
    await datTour.save();

    // Gửi email thông báo
    const customerEmail = datTour.userId.email;
    const customerName = datTour.userId.name || 'Quý khách';

    await sendEmail({
      to: customerEmail,
      subject: 'Thông báo từ chối đơn đặt tour',
      html: `
        <p>Xin chào ${customerName},</p>
        <p>Chúng tôi rất tiếc phải thông báo rằng đơn đặt tour của bạn đã bị từ chối.</p>
        <p><strong>Lý do từ chối:</strong> ${lyDoTuChoi}</p>
        <p>Nếu bạn có thắc mắc hoặc cần hỗ trợ, vui lòng liên hệ lại với chúng tôi.</p>
        <p>Trân trọng,</p>
        <p>Đội ngũ hỗ trợ</p>
      `
    });

    res.json({ message: 'Đã từ chối đơn đặt tour và gửi email cho khách hàng', datTour });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Đã xảy ra lỗi máy chủ' });
  }
};

