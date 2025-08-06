import { ChuKhachSan } from "../model/ChuKhachSan"; // Import the ChuKhachSan model
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from "validator";
import sendEmail from "../utils/sendEmail";
import fs from "fs";
import path from "path";
import { promisify } from "util";
const writeFileAsync = promisify(fs.writeFile);
const unlinkAsync = promisify(fs.unlink);
import { KhachSan } from "../model/KhachSan";
// Middleware for authenticating JWT token
export const authenticateToken = (req, res, next) => {
  const token = req.headers["authorization"];
  if (!token)
    return res
      .status(401)
      .json({ message: "Access denied. No token provided." });

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "defaultsecret"
    );
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ message: "Invalid or expired token." });
  }
};

// Middleware for checking role
export const authorizeRole = (allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: "Access denied. Insufficient permissions." });
  }
  next();
};

// Register a new ChuKhachSan
export const registerChuKhachSan = async (req, res) => {
  try {
    const { email, matKhau, hoten, cccd, ngaySinh, sdt, adminKs, role } =
      req.body;

    if (
      !email ||
      !matKhau ||
      !hoten ||
      !cccd ||
      !ngaySinh ||
      !sdt ||
      !adminKs
    ) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email format." });
    }

    const existingUser = await ChuKhachSan.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists." });
    }

    const hashedPassword = await bcrypt.hash(matKhau, 10);

    const newChuKhachSan = new ChuKhachSan({
      email,
      matKhau: hashedPassword,
      hoten,
      cccd,
      ngaySinh,
      sdt,
      adminKs,
      role: role || "hotelOwner", // default role
    });

    await newChuKhachSan.save();

    res.status(201).json({ message: "User registered successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login
export const loginChuKhachSan = async (req, res) => {
  try {
    let { email, matKhau } = req.body;
    email = email?.trim().toLowerCase();

    if (!email || !matKhau) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ email và mật khẩu." });
    }

    const chuKhachSan = await ChuKhachSan.findOne({ email });

    if (!chuKhachSan) {
      return res.status(404).json({ message: "Email không tồn tại." });
    }

    const isPasswordValid = await bcrypt.compare(matKhau, chuKhachSan.matKhau);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Mật khẩu không chính xác." });
    }
    const wasFirstLogin = chuKhachSan.isFirstLogin;
    if (wasFirstLogin) {
      chuKhachSan.isFirstLogin = false;
      await chuKhachSan.save();
    }

    const token = jwt.sign(
      {
        id: chuKhachSan._id,
        role: chuKhachSan.role,
      },
      process.env.JWT_SECRET || "defaultsecret",
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Đăng nhập thành công.",
      token,
      firstLogin: wasFirstLogin, // Trả về true nếu lần đầu
      chuKhachSan: {
        id: chuKhachSan._id,
        hoten: chuKhachSan.hoten,
        email: chuKhachSan.email,
        sdt: chuKhachSan.sdt,
        adminKs: chuKhachSan.adminKs,
        role: chuKhachSan.role,
      },
    });
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ. Vui lòng thử lại sau." });
  }
};
// Get profile
export const getUserProfile = async (req, res) => {
  try {
    const { id } = req.user;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const userProfile = await ChuKhachSan.findById(id);
    if (!userProfile) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json(userProfile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// CRUD functions (optional use of authorizeRole middleware)

export const getAllChuKhachSan = async (req, res) => {
  try {
    const data = await ChuKhachSan.find();
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getChuKhachSanById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid ObjectId format." });
    }

    const data = await ChuKhachSan.findById(id);
    if (!data) return res.status(404).json({ message: "User not found." });

    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addChuKhachSan = async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash(req.body.matKhau, 10);

    const data = new ChuKhachSan({
      ...req.body,
      matKhau: hashedPassword,
      isFirstLogin: true,
    });

    await data.save();

    //  Tạo nội dung hợp đồng (giản lược, có thể nâng cấp thành PDF)
    const hopDongContent = `
CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc
-------------------------------

HỢP ĐỒNG HỢP TÁC QUẢN LÝ KHÁCH SẠN

Số: ....../HĐHTKS

Hôm nay, ngày ${new Date().toLocaleDateString("vi-VN")}, chúng tôi gồm có:

BÊN A: CÔNG TY QUẢN LÝ HỆ THỐNG DU LỊCH
Địa chỉ: 53 Võ Liêm Sơn, Phường 4, Quận 8, TP. Hồ Chí Minh
Điện thoại: 0387646729
Đại diện: Phạm Hoàng Toàn
Chức vụ: Trưởng Phòng

VÀ

BÊN B: CHỦ KHÁCH SẠN
Họ và tên: ${data.hoten}
Email: ${data.email}
Số điện thoại: ${data.sdt}
Số CCCD/CMND: ${data.cccd}
Ngày sinh: ${new Date(data.ngaySinh).toLocaleDateString("vi-VN")}
Thời gian bắt đầu hợp đồng: ${
      data.thoiGianHopDongBatDau
        ? new Date(data.thoiGianHopDongBatDau).toLocaleDateString("vi-VN")
        : "Chưa xác định"
    }
Thời gian kết thúc hợp đồng: ${
      data.thoiGianHopDongKetThuc
        ? new Date(data.thoiGianHopDongKetThuc).toLocaleDateString("vi-VN")
        : "Chưa xác định"
    }

Hai bên cùng nhau thỏa thuận ký kết Hợp đồng Hợp tác Quản lý Khách sạn với các điều khoản sau:

**ĐIỀU 1: NỘI DUNG HỢP TÁC**
Bên B đồng ý cho Bên A thực hiện việc quản lý và vận hành khách sạn theo các điều khoản trong hợp đồng này.

**ĐIỀU 2: THỜI HẠN HỢP ĐỒNG**
Hợp đồng có hiệu lực từ ngày ${
      data.thoiGianHopDongBatDau
        ? new Date(data.thoiGianHopDongBatDau).toLocaleDateString("vi-VN")
        : "......"
    } đến ngày ${
      data.thoiGianHopDongKetThuc
        ? new Date(data.thoiGianHopDongKetThuc).toLocaleDateString("vi-VN")
        : "......"
    }.

**ĐIỀU 3: TRÁCH NHIỆM VÀ QUYỀN LỢI CỦA CÁC BÊN**
- Bên A chịu trách nhiệm về quản lý vận hành, điều phối nhân sự, đặt phòng qua hệ thống.
- Bên B có trách nhiệm cung cấp cơ sở vật chất và hỗ trợ vận hành theo nhu cầu thực tế.

**ĐIỀU 4: ĐIỀU KHOẢN CHUNG**
- Hai bên cam kết thực hiện đúng các điều khoản đã ghi trong hợp đồng.
- Trong trường hợp có tranh chấp, hai bên sẽ cùng nhau thương lượng để giải quyết.
- Hợp đồng này được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau.

ĐẠI DIỆN BÊN A                              ĐẠI DIỆN BÊN B

(Ký, ghi rõ họ tên)                        (Ký, ghi rõ họ tên)
`;

    const fileName = `contract_${data._id}.txt`;
    const filePath = path.join("/hopdong", fileName); // hoặc thư mục tạm hệ thống

    await writeFileAsync(filePath, hopDongContent);

    // Gửi email
    const html = `
      <h2>Chào mừng đến với hệ thống khách sạn</h2>
      <p>Tài khoản của bạn đã được tạo thành công:</p>
      <ul>
          <li><b>Email:</b> ${data.email}</li>
          <li><b>Mật khẩu:</b> ${req.body.matKhau}</li>
      </ul>
      <p>Hợp đồng hợp tác được đính kèm trong email này. Vui lòng đọc kỹ.</p>
    `;

    await sendEmail(
      data.email,
      "Thông tin tài khoản chủ khách sạn & Hợp đồng",
      html,
      filePath,
      fileName
    );
    await unlinkAsync(filePath);

    res.status(201).json({
      message: "Tạo tài khoản thành công.",
      chuKhachSan: {
        id: data._id,
        email: data.email,
        hoten: data.hoten,
        sdt: data.sdt,
        role: data.role,
        thoiGianHopDongBatDau: data.thoiGianHopDongBatDau,
        thoiGianHopDongKetThuc: data.thoiGianHopDongKetThuc,
      },
    });
  } catch (error) {
    console.error("Lỗi tạo chủ khách sạn:", error);
    res.status(400).json({ message: error.message });
  }
};

export const updateChuKhachSan = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: "No data provided for update." });
    }

    let shouldSendUnlockEmail = false;

    // Nếu cập nhật ngày kết thúc hợp đồng và ngày đó > hôm nay → mở khóa tài khoản
    if (req.body.thoiGianHopDongKetThuc) {
      const newEndDate = new Date(req.body.thoiGianHopDongKetThuc);
      const today = new Date();
      if (newEndDate > today) {
        req.body.isLocked = false;
        shouldSendUnlockEmail = true;
      }
    }

    const updatedUser = await ChuKhachSan.findByIdAndUpdate(id, req.body, {
      new: true,
    });

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found." });
    }
    if (shouldSendUnlockEmail) {
      await KhachSan.updateMany(
        { chuKhachSanId: updatedUser._id },
        { isLocked: false }
      );

      const html = `
        <h3>THÔNG BÁO MỞ KHÓA TÀI KHOẢN</h3>
        <p>Kính gửi: <strong>${updatedUser.hoten || updatedUser.email}</strong></p>
        <p>Hợp đồng quản lý khách sạn của bạn đã được gia hạn đến ngày <b>${new Date(
          updatedUser.thoiGianHopDongKetThuc
        ).toLocaleDateString("vi-VN")}</b>.</p>
        <p>Tài khoản và các khách sạn của bạn đã được mở khóa và có thể tiếp tục hoạt động.</p>
        <br/>
        <p>Trân trọng,<br/>Hệ thống quản lý khách sạn</p>
      `;

      await sendEmail(updatedUser.email, "Thông báo mở khóa tài khoản", html);
    }

    res.json(updatedUser);
  } catch (error) {
    console.error("Error updating ChuKhachSan:", error);
    res.status(400).json({ message: error.message });
  }
};
export const deleteChuKhachSan = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "ID không hợp lệ." });
  }

  try {
    const data = await ChuKhachSan.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!data) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản." });
    }
    await KhachSan.updateMany(
      { chuKhachSanId: data._id },
      { isLocked: true }
    );

    res.json({
      message: "Tài khoản và các khách sạn đã bị khóa thành công.",
      chuKhachSan: data,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    console.log("Bắt đầu changePassword");

    const userId = req.userId;
    console.log("UserId lấy từ req.userId:", userId);

    const { newPassword } = req.body;
    console.log("Mật khẩu mới nhận được:", newPassword ? "[có]" : "[không có]");

    if (!newPassword || newPassword.length < 6) {
      console.log("Lỗi: Mật khẩu mới không hợp lệ hoặc quá ngắn");
      return res
        .status(400)
        .json({ message: "Mật khẩu mới phải từ 6 ký tự trở lên." });
    }

    const user = await ChuKhachSan.findById(userId);
    if (!user) {
      console.log(`Không tìm thấy user với ID: ${userId}`);
      return res.status(404).json({ message: "Người dùng không tồn tại." });
    }

    console.log("Tìm thấy user:", user.email);

    // Mã hóa mật khẩu mới
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    console.log("Mật khẩu đã được mã hóa");

    // Cập nhật mật khẩu và cờ isFirstLogin
    user.matKhau = hashedPassword;
    user.isFirstLogin = false;
    await user.save();
    console.log("Cập nhật mật khẩu và isFirstLogin thành công");

    res.status(200).json({
      message: "Đổi mật khẩu thành công.",
      chuKhachSan: {
        id: user._id,
        email: user.email,
        hoten: user.hoten,
        sdt: user.sdt,
        adminKs: user.adminKs,
        role: user.role,
        isFirstLogin: user.isFirstLogin,
      },
    });
  } catch (error) {
    console.error("Lỗi đổi mật khẩu:", error);
    res.status(500).json({ message: "Lỗi máy chủ. Vui lòng thử lại sau." });
  }
};


export const autoLockExpiredHotelOwners = async () => {
  try {
    const today = new Date();

    const expiredOwners = await ChuKhachSan.find({
      thoiGianHopDongKetThuc: { $lt: today },
      isLocked: false,
    });

    for (const owner of expiredOwners) {
      owner.isLocked = true;
      await owner.save();

    
      await KhachSan.updateMany(
        { chuKhachSanId: owner._id },
        { isLocked: true }
      );

      
      const html = `
        <h3>THÔNG BÁO HẾT HẠN HỢP ĐỒNG</h3>
        <p>Kính gửi: <strong>${owner.hoten}</strong></p>
        <p>Hợp đồng quản lý khách sạn của bạn đã hết hạn vào ngày <b>${new Date(
          owner.thoiGianHopDongKetThuc
        ).toLocaleDateString("vi-VN")}</b>.</p>
        <p>Tài khoản của bạn đã tạm thời bị khóa. Các khách sạn do bạn quản lý cũng đã bị tạm khóa.</p>
        <p>Vui lòng liên hệ quản trị viên để gia hạn hợp đồng.</p>
        <br/>
        <p>Trân trọng,<br/>Hệ thống quản lý khách sạn</p>
      `;

      await sendEmail(owner.email, "Thông báo hết hạn hợp đồng", html);
    }

    return {
      message: `${expiredOwners.length} chủ khách sạn đã bị khóa.`,
    };
  } catch (error) {
    console.error("Lỗi autoLockExpiredHotelOwners:", error);
    return { message: "Có lỗi xảy ra khi khóa tài khoản tự động.", error };
  }
};
