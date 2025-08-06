import mongoose from 'mongoose';


const DatTourSchema = new mongoose.Schema({
  tourId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tour',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'KhachHang', // hoặc 'KhachHang' nếu bạn tách riêng bảng khách hàng
    required: true
  },
  soLuongNguoiLon: {
    type: Number,
    required: true,
    min: 1
  },
  soLuongTreEm: {
    type: Number,
    default: 0,
    min: 0
  },
  tongTien: {
    type: Number,
    required: true,
    min: 0
  },
  trangThaiThanhToan: {
    type: String,
    enum: ['Chưa thanh toán', 'Đã thanh toán', 'Đã hủy'],
    default: 'Chưa thanh toán'
  },
  phuongThucThanhToan: {
    type: String,
    enum: ['Tiền mặt', 'Chuyển khoản', 'VNPay', 'MoMo', 'ZaloPay'],
    default: 'Tiền mặt'
  },
  ghiChu: {
    type: String
  },
  ngayDat: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});


const DatTour =mongoose.model('DatTour', DatTourSchema);

export default DatTour;