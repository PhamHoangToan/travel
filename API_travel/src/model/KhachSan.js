import mongoose from 'mongoose';

const KhachSanSchema = new mongoose.Schema({
    // id: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    tenKS: String,
    diaChi: String,
    wifi: Boolean,
    moTa: String,
    trangThai: String,
    hinhAnh: String,
    gia: {
        type: Number,
        required: true,  
        default: 0       
      },
    soPhong:Number,
    soSao:Number,
    kinhDo: Number,  
    viDo: Number ,
    chuKhachSanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChuKhachSan',
      required: true 
  },
  
  isLocked: { type: Boolean, default: false }

});


const KhachSan = mongoose.models.KhachSan || mongoose.model('KhachSan', KhachSanSchema);

export { KhachSan };
