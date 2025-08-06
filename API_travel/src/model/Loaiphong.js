import mongoose from 'mongoose';
const LoaiPhongSchema = new mongoose.Schema({
    idLp: { type: String },
    tenLp: { type: String },
    soLuong: { type: Number }
  });
const LoaiPhong= mongoose.models.LoaiPhong || mongoose.model('LoaiPhong', LoaiPhongSchema);

export default LoaiPhong;  