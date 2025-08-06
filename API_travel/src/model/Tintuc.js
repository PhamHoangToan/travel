import mongoose from 'mongoose';

const TinTucSchema = new mongoose.Schema(
  {
    tieuDe: { type: String, required: true },           
    noiDung: { type: String, required: true },          
    hinhAnh: { type: String, default: null },           
    loaiTin: { type: String, default: 'Thông báo' },    
    ngayDang: { type: Date, default: Date.now },        
    tacGia: { type: String, default: 'Admin' }          
  },
  {
    timestamps: true // Tự động thêm createdAt và updatedAt
  }
);

const TinTuc = mongoose.models.TinTuc || mongoose.model('TinTuc', TinTucSchema);

export default TinTuc;
