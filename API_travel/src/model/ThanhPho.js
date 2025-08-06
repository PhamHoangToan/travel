import mongoose from "mongoose";

const thanhPhoSchema = new mongoose.Schema(
  {
    tenThanhPho: { type: String, required: true },
    hinhAnh: { type: String, required: true },
    isLocked: { type: Boolean, default: false }

  },
  { timestamps: true }
);

// ✅ KHẮC PHỤC LỖI OverwriteModelError:
export default mongoose.models.ThanhPho || mongoose.model("ThanhPho", thanhPhoSchema);
