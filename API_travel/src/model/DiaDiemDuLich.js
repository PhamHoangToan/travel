  import mongoose from 'mongoose';

  const DiaDiemDuLichSchema = new mongoose.Schema({
    tenDiaDiem: {
      type: String,
      required: true,
      trim: true
    },
    moTa: {
      type: String
    },
    hinhAnh: [String], // Có thể chứa nhiều hình
    kinhDo: {
      type: Number
    },
    viDo: {
      type: Number
    },
    loaiDiaDiem: {
      type: String,
      enum: ['Thành phố', 'Bãi biển', 'Núi rừng', 'Di tích', 'Khác'],
      default: 'Khác'
    },
    trangThai: {
      type: String,
      enum: ['Active', 'Hidden'],
      default: 'Active'
    },
    thanhPhoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ThanhPho',
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  });

  const DiaDiemDuLich = mongoose.model('DiaDiemDuLich', DiaDiemDuLichSchema);

  export default DiaDiemDuLich;
