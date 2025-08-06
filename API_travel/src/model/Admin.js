import mongoose from 'mongoose';

const AdminSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    matKhau: { type: String, required: true },
    hoten: { type: String, required: true },
    role: { type: String, default: "admin" }
  },
  { timestamps: true }
);


const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);

export { Admin };
