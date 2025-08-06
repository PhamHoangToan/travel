import mongoose from 'mongoose';

const PhongSchema = new mongoose.Schema({
  tenPhong: { type: String },
  gia: { type: Number },
  soLuongPhong: { type: Number },
  mayLanh: { type: Boolean },
  wifi: { type: Boolean },
  isLocked: { type: Boolean, default: false },

capacity: { type: Number, required: true }, 
  idLp: { type: mongoose.Schema.Types.ObjectId, ref: 'LoaiPhong', required: true },
  hinhAnhPhong: { type: String },
  idks: { type: mongoose.Schema.Types.ObjectId, ref: 'KhachSan', required: true },
    availableDates: {
  type: [Date],
  default: []
},

     bookedDates: [{ type: Date }]
  });
  
  

const Phong = mongoose.models.Phong || mongoose.model('Phong', PhongSchema);

export default Phong;
