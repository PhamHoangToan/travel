import DonViVanChuyen from '../model/DonViVanChuyen.js';
import jwt from 'jsonwebtoken';
import validator from "validator";
import sendEmail from "../utils/sendEmail"
import bcrypt from 'bcryptjs';
import path from "path";
import bcrypt from "bcryptjs";
import  Car from "../model/Car";
import { writeFile, unlink } from "fs/promises";
import mongoose from 'mongoose';
import Tour from '../model/Tour.js';
export const registerDonViVanChuyen = async (req, res) => {
  try {
    const { companyName, email, phoneNumber, address, password } = req.body;

    const existingAgency = await DonViVanChuyen.findOne({ email });
    if (existingAgency) {
      return res.status(400).json({ message: 'Email đã tồn tại' });
    }

    const newAgency = new DonViVanChuyen({
      companyName,
      email,
      phoneNumber,
      address,
      password
    });

    await newAgency.save();
    res.status(201).json({ message: 'Đăng ký thành công', data: newAgency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const loginDonViVanChuyen = async (req, res) => {
  try {
    const { email, matKhau } = req.body;

    if (!email || !matKhau) {
      return res.status(400).json({ message: "Email và mật khẩu là bắt buộc." });
    }

    const agency = await DonViVanChuyen.findOne({ email });
    if (!agency) {
      return res.status(404).json({ message: "Email không tồn tại." });
    }

    const isPasswordValid = await agency.comparePassword(matKhau);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Mật khẩu không đúng." });
    }

    const token = jwt.sign(
      { id: agency._id, role: agency.role },
      process.env.JWT_SECRET ,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Đăng nhập thành công",
      token,
      agency: {
        id: agency._id,
        companyName: agency.companyName,
        email: agency.email,
        phoneNumber: agency.phoneNumber,
        address: agency.address,
        role: agency.role,
      },
      firstLogin: agency.isFirstLogin === true,
    });
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);
    res.status(500).json({ message: "Lỗi máy chủ." });
  }
};

export const getAllDonViVanChuyen = async (req, res) => {
  try {
    const agencies = await DonViVanChuyen.find();
    res.status(200).json(agencies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDonViVanChuyenById = async (req, res) => {
  try {
    const agency = await DonViVanChuyen.findById(req.params.id);
    if (!agency) {
      return res.status(404).json({ message: 'Không tìm thấy đơn vị vận chuyển' });
    }
    res.status(200).json(agency);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateDonViVanChuyen = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "ID không hợp lệ" });
  }

  try {
    let shouldUnlock = false;

    if (req.body.thoiGianHopDongKetThuc) {
      const newEndDate = new Date(req.body.thoiGianHopDongKetThuc);
      const today = new Date();
      if (newEndDate > today) {
        req.body.isLocked = false;
        shouldUnlock = true;
      }
    }

    const updated = await DonViVanChuyen.findByIdAndUpdate(id, req.body, {
      new: true,
    });

    if (!updated) {
      return res.status(404).json({ message: "Không tìm thấy đơn vị vận chuyển" });
    }
    if (shouldUnlock) {
      await Car.updateMany({ donViVanChuyenId: id }, { isLocked: false });
      await Tour.updateMany({ transportCompanyId: id }, { isLocked: false });

      const html = `
        <h3>THÔNG BÁO MỞ KHÓA TÀI KHOẢN</h3>
        <p>Kính gửi: <strong>${updated.companyName}</strong></p>
        <p>Hợp đồng của bạn đã được gia hạn đến ngày <b>${new Date(
          updated.thoiGianHopDongKetThuc
        ).toLocaleDateString("vi-VN")}</b>.</p>
        <p>Tài khoản của bạn và các dịch vụ liên quan đã được <b>mở khóa</b>.</p>
        <br/>
        <p>Trân trọng,<br/>Hệ thống quản lý vận chuyển</p>
      `;
      await sendEmail(updated.email, "Thông báo mở khóa tài khoản", html);
    }

    res.status(200).json({ message: "Cập nhật thành công", data: updated });
  } catch (error) {
    console.error("Lỗi cập nhật đơn vị vận chuyển:", error);
    res.status(500).json({ message: error.message });
  }
};
export const deleteDonViVanChuyen = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "ID không hợp lệ." });
  }

  try {
    const updated = await DonViVanChuyen.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Không tìm thấy đơn vị vận chuyển." });
    }
    await Car.updateMany({ donViVanChuyenId: id }, { isLocked: true });
    await Tour.updateMany({ transportCompanyId: id }, { isLocked: true });

    res.json({
      message: "Đơn vị vận chuyển và các dịch vụ liên quan đã bị khóa thành công.",
      donViVanChuyen: updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


export const updateDonViVanChuyenStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['Active', 'Inactive'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const updated = await DonViVanChuyen.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Không tìm thấy đơn vị vận chuyển' });
    }

    res.status(200).json({ message: 'Cập nhật trạng thái thành công', data: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



export const addDonViVanChuyen = async (req, res) => {
  try {
    const {
      companyName,
      email,
      phoneNumber,
      address,
      matKhau,
      role,
      thoiGianHopDongBatDau,
      thoiGianHopDongKetThuc,
    } = req.body;

    if (!companyName || !email || !phoneNumber || !address || !matKhau) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin." });
    }

    const existing = await DonViVanChuyen.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "Email đã được đăng ký." });
    }

    const newAgency = new DonViVanChuyen({
      companyName,
      email,
      phoneNumber,
      address,
      matKhau,
      role: role || "transportAgency",
      status: "Active",
      isFirstLogin: true,
      thoiGianHopDongBatDau,
      thoiGianHopDongKetThuc,
    });

    await newAgency.save();

    // Tạo nội dung hợp đồng
    const hopDongContent = `
CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc
-------------------------------

HỢP ĐỒNG HỢP TÁC VẬN CHUYỂN

Số: ....../HĐHTVC

Hôm nay, ngày ${new Date().toLocaleDateString("vi-VN")}, chúng tôi gồm có:

BÊN A: CÔNG TY QUẢN LÝ HỆ THỐNG DU LỊCH
Địa chỉ: 53 Võ Liêm Sơn, Phường 4, Quận 8, TP. Hồ Chí Minh
Điện thoại: 0387646729
Đại diện: Phạm Hoàng Toàn
Chức vụ: Trưởng Phòng

VÀ

BÊN B: ĐƠN VỊ VẬN CHUYỂN
Tên công ty: ${companyName}
Email: ${email}
Số điện thoại: ${phoneNumber}
Địa chỉ: ${address}
Thời gian bắt đầu hợp đồng: ${
      thoiGianHopDongBatDau
        ? new Date(thoiGianHopDongBatDau).toLocaleDateString("vi-VN")
        : "Chưa xác định"
    }
Thời gian kết thúc hợp đồng: ${
      thoiGianHopDongKetThuc
        ? new Date(thoiGianHopDongKetThuc).toLocaleDateString("vi-VN")
        : "Chưa xác định"
    }

**ĐIỀU 1: NỘI DUNG HỢP TÁC**
Bên B cung cấp dịch vụ vận chuyển theo yêu cầu đặt dịch vụ từ hệ thống của Bên A.

**ĐIỀU 2: THỜI HẠN HỢP ĐỒNG**
Hợp đồng có hiệu lực từ ${
      thoiGianHopDongBatDau
        ? new Date(thoiGianHopDongBatDau).toLocaleDateString("vi-VN")
        : "......"
    } đến ${
      thoiGianHopDongKetThuc
        ? new Date(thoiGianHopDongKetThuc).toLocaleDateString("vi-VN")
        : "......"
    }.

**ĐIỀU 3: TRÁCH NHIỆM VÀ QUYỀN LỢI CỦA CÁC BÊN**
- Bên A chịu trách nhiệm phân phối đơn hàng, theo dõi và đánh giá hiệu quả vận chuyển.
- Bên B chịu trách nhiệm thực hiện dịch vụ vận chuyển đúng thời gian, đúng yêu cầu.

**ĐIỀU 4: ĐIỀU KHOẢN CHUNG**
- Hai bên cam kết thực hiện đúng hợp đồng.
- Tranh chấp sẽ được thương lượng hòa giải.
- Hợp đồng có giá trị pháp lý như nhau, mỗi bên giữ 01 bản.

ĐẠI DIỆN BÊN A                              ĐẠI DIỆN BÊN B

(Ký, ghi rõ họ tên)                        (Ký, ghi rõ họ tên)
`;

    const fileName = `contract_transport_${newAgency._id}.txt`;
    const filePath = path.join("/hopdong", fileName);

    await writeFile(filePath, hopDongContent);

    // Gửi email kèm hợp đồng
    const subject = "Thông tin tài khoản đơn vị vận chuyển & Hợp đồng";
    const html = `
      <h2>Xin chào ${companyName},</h2>
      <p>Tài khoản vận chuyển đã được tạo thành công:</p>
      <ul>
        <li>Email: ${email}</li>
        <li>Mật khẩu: ${matKhau}</li>
      </ul>
      <p>Hợp đồng hợp tác được đính kèm trong email này. Vui lòng đọc kỹ.</p>
    `;

    await sendEmail(email, subject, html, filePath, fileName);

    await unlink(filePath);

    res.status(201).json({
      message: "Thêm đơn vị vận chuyển thành công.",
      agency: {
        id: newAgency._id,
        companyName: newAgency.companyName,
        email: newAgency.email,
        phoneNumber: newAgency.phoneNumber,
        address: newAgency.address,
        role: newAgency.role,
        status: newAgency.status,
        isFirstLogin: newAgency.isFirstLogin,
        thoiGianHopDongBatDau: newAgency.thoiGianHopDongBatDau,
        thoiGianHopDongKetThuc: newAgency.thoiGianHopDongKetThuc,
      },
    });
  } catch (error) {
    console.error("Lỗi khi thêm đơn vị vận chuyển:", error);
    res.status(500).json({ message: "Lỗi máy chủ." });
  }
};

export const changePassword = async (req, res) => {
  try {
    const userId = req.userId;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "Mật khẩu mới phải từ 6 ký tự trở lên." });
    }

    const user = await DonViVanChuyen.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Người dùng không tồn tại." });
    }

    // Gán mật khẩu mới (không mã hóa)
    user.matKhau = newPassword;
    user.isFirstLogin = false;

    // Đặt cờ để middleware pre('save') KHÔNG mã hóa lại
    user.markModified('matKhau'); // cần thiết nếu bạn vẫn giữ middleware

    await user.save();

    res.status(200).json({
      message: "Đổi mật khẩu thành công.",
      donViVanChuyen: {
        id: user._id,
        email: user.email,
        companyName: user.companyName,
        phoneNumber: user.phoneNumber,
        address: user.address,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Lỗi đổi mật khẩu:", error);
    res.status(500).json({ message: "Lỗi máy chủ. Vui lòng thử lại sau." });
  }
};



export const autoLockExpiredTransportAgencies = async () => {
  try {
    const today = new Date();

    // Tìm các đơn vị vận chuyển đã hết hạn hợp đồng và chưa bị khóa
    const expiredAgencies = await DonViVanChuyen.find({
      thoiGianHopDongKetThuc: { $lt: today },
      isLocked: false,
    });

    for (const agency of expiredAgencies) {
      
      agency.isLocked = true;
      await agency.save();

     
      await Car.updateMany(
        { donViVanChuyenId: agency._id },
        { isLocked: true }
      );
      await Tour.updateMany(
        { transportCompanyId: agency._id },
        { isLocked: true }
      );
      const html = `
        <h3>THÔNG BÁO HẾT HẠN HỢP ĐỒNG</h3>
        <p>Kính gửi: <strong>${agency.companyName}</strong></p>
        <p>Hợp đồng hợp tác của bạn đã hết hạn vào ngày <b>${new Date(
          agency.thoiGianHopDongKetThuc
        ).toLocaleDateString("vi-VN")}</b>.</p>
        <p>Tài khoản của bạn cùng với các dịch vụ liên quan (xe, tour) đã bị tạm khóa.</p>
        <p>Vui lòng liên hệ quản trị viên để gia hạn hợp đồng và kích hoạt lại tài khoản.</p>
        <br/>
        <p>Trân trọng,<br/>Hệ thống quản lý du lịch</p>
      `;

      await sendEmail(
        agency.email,
        "Thông báo hết hạn hợp đồng vận chuyển",
        html
      );
    }

    return {
      message: `${expiredAgencies.length} đơn vị vận chuyển đã bị khóa cùng với xe và tour của họ.`,
    };
  } catch (error) {
    console.error("Lỗi autoLockExpiredTransportAgencies:", error);
    return {
      message: "Có lỗi xảy ra khi tự động khóa đơn vị vận chuyển.",
      error,
    };
  }
};