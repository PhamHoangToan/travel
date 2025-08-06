// models/ItineraryTemplate.js
import mongoose from 'mongoose';

const ItineraryTemplateSchema = new mongoose.Schema({
  diaDiem: { type: mongoose.Schema.Types.ObjectId, ref: 'DiaDiemDuLich' },
  soNgay: Number,
  lichTrinhTheoNgay: [
    {
      ngay: Number,
      hoatDong: [
        {
          ten: String,
          diaChi: String,
          moTa: String,
          diaDiemLienQuan: { type: mongoose.Schema.Types.ObjectId, ref: 'DiaDiemDuLich' },
          thoiGianDuKien: Number,
        },
      ],
    },
  ],
});

const ItineraryTemplate = mongoose.model('ItineraryTemplate', ItineraryTemplateSchema);
export default ItineraryTemplate;
