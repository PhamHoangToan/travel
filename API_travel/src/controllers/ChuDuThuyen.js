import { ChuDuThuyen } from "../model/ChuDuThuyen"; // Import the ChuDuThuyen model
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from "validator";
import sendEmail from "../utils/sendEmail"
import { DuThuyen } from "../model/DuThuyen";
import bcrypt from "bcrypt";
import path from "path";
import { writeFile as writeFileCallback, unlink as unlinkCallback } from "fs";
import { promisify } from "util";
import sendEmail from "../utils/sendEmail";

const writeFileAsync = promisify(writeFileCallback);
const unlinkAsync = promisify(unlinkCallback);

// Middleware for authenticating JWT token
export const authenticateToken = (req, res, next) => {
    const token = req.headers["authorization"];
    if (!token) return res.status(401).json({ message: "Access denied. No token provided." });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "defaultsecret");
        req.user = decoded;
        next();
    } catch (err) {
        res.status(403).json({ message: "Invalid or expired token." });
    }
};

// Middleware for checking role
export const authorizeRole = (allowedRoles) => (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ message: "Access denied. Insufficient permissions." });
    }
    next();
};

// Register a new ChuDuThuyen
export const registerChuDuThuyen = async (req, res) => {
    try {
        const { name, email, phoneNumber, address, matKhau, duThuyenSoHuu, role } = req.body;

        if (!name || !email || !phoneNumber || !address || !matKhau) {
            return res.status(400).json({ message: "All required fields must be provided." });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ message: "Invalid email format." });
        }

        const existingUser = await ChuDuThuyen.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "Email already exists." });
        }

        const hashedPassword = await bcrypt.hash(matKhau, 10);

        const newChuDuThuyen = new ChuDuThuyen({
            name,
            email,
            phoneNumber,
            address,
            matKhau: hashedPassword,
            duThuyenSoHuu: duThuyenSoHuu || [],
            role: role || "yachtOwner", // default role
        });

        await newChuDuThuyen.save();

        res.status(201).json({ message: "User registered successfully." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Login
export const loginChuDuThuyen = async (req, res) => {
  try {
    const { email, matKhau } = req.body;

    if (!email || !matKhau) {
      return res.status(400).json({ message: "Email và mật khẩu là bắt buộc." });
    }

    const chuDuThuyen = await ChuDuThuyen.findOne({ email });
    if (!chuDuThuyen) {
      return res.status(404).json({ message: "Email không tồn tại." });
    }

    const isPasswordValid = await bcrypt.compare(matKhau, chuDuThuyen.matKhau);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Mật khẩu không đúng." });
    }

    const token = jwt.sign(
      { id: chuDuThuyen._id, role: chuDuThuyen.role },
      process.env.JWT_SECRET || "defaultsecret",
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Đăng nhập thành công",
      token,
      chuDuThuyen: {
        id: chuDuThuyen._id,
        name: chuDuThuyen.name,
        email: chuDuThuyen.email,
        phoneNumber: chuDuThuyen.phoneNumber,
        address: chuDuThuyen.address,
        role: chuDuThuyen.role,
      },
      firstLogin: chuDuThuyen.isFirstLogin === true,
    });
  } catch (err) {
    console.error("Lỗi đăng nhập:", err);
    res.status(500).json({ message: "Lỗi máy chủ." });
  }
};
// Get profile
export const getUserProfile = async (req, res) => {
    try {
        const { id } = req.user;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        const userProfile = await ChuDuThuyen.findById(id);
        if (!userProfile) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json(userProfile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAllChuDuThuyen = async (req, res) => {
    try {
        const data = await ChuDuThuyen.find();
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getChuDuThuyenById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid ObjectId format." });
        }

        const data = await ChuDuThuyen.findById(id);
        if (!data) return res.status(404).json({ message: "User not found." });

        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const addChuDuThuyen = async (req, res) => {
  try {
    const {
      name,
      email,
      phoneNumber,
      address,
      matKhau,
      thoiGianHopDongBatDau,
      thoiGianHopDongKetThuc,
    } = req.body;

    if (!name || !email || !phoneNumber || !address || !matKhau) {
      return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin bắt buộc." });
    }

    const hashedPassword = await bcrypt.hash(matKhau, 10);

    const data = new ChuDuThuyen({
      name,
      email,
      phoneNumber,
      address,
      matKhau: hashedPassword,
      isFirstLogin: true,
      thoiGianHopDongBatDau,
      thoiGianHopDongKetThuc,
    });

    await data.save();

    // Tạo nội dung hợp đồng
    const hopDongContent = `
CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc
-------------------------------

HỢP ĐỒNG HỢP TÁC QUẢN LÝ DU THUYỀN

Số: ....../HĐHTDT

Hôm nay, ngày ${new Date().toLocaleDateString("vi-VN")}, chúng tôi gồm có:

BÊN A: CÔNG TY QUẢN LÝ HỆ THỐNG DU LỊCH
Địa chỉ: 53 Võ Liêm Sơn, Phường 4, Quận 8, TP. Hồ Chí Minh
Điện thoại: 0387646729
Đại diện: Phạm Hoàng Toàn
Chức vụ: Trưởng Phòng

VÀ

BÊN B: CHỦ DU THUYỀN
Họ và tên: ${name}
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

Hai bên đồng ý ký kết hợp đồng với các điều khoản sau:

**ĐIỀU 1: NỘI DUNG HỢP TÁC**
Bên B đồng ý để Bên A quản lý và vận hành du thuyền theo nội dung hợp đồng này.

**ĐIỀU 2: THỜI HẠN HỢP ĐỒNG**
Hiệu lực từ ${
      thoiGianHopDongBatDau
        ? new Date(thoiGianHopDongBatDau).toLocaleDateString("vi-VN")
        : "......"
    } đến ${
      thoiGianHopDongKetThuc
        ? new Date(thoiGianHopDongKetThuc).toLocaleDateString("vi-VN")
        : "......"
    }

**ĐIỀU 3: TRÁCH NHIỆM VÀ QUYỀN LỢI**
- Bên A: quản lý hệ thống, điều phối lịch trình, vận hành du thuyền.
- Bên B: cung cấp phương tiện, duy trì chất lượng dịch vụ.

**ĐIỀU 4: ĐIỀU KHOẢN CHUNG**
- Hai bên tuân thủ các điều khoản đã cam kết.
- Tranh chấp phát sinh sẽ được giải quyết trên tinh thần hợp tác.

Hợp đồng này gồm 02 bản, mỗi bên giữ 01 bản.

ĐẠI DIỆN BÊN A                              ĐẠI DIỆN BÊN B

(Ký, ghi rõ họ tên)                        (Ký, ghi rõ họ tên)
`;

    const fileName = `contract_yacht_${data._id}.txt`;
     const filePath = path.join("/hopdong", fileName);

    await writeFileAsync(filePath, hopDongContent);

    const htmlContent = `
      <h2>Chào mừng đến với hệ thống quản lý du thuyền</h2>
      <p>Tài khoản của bạn đã được tạo thành công:</p>
      <ul>
        <li><b>Email:</b> ${email}</li>
        <li><b>Mật khẩu:</b> ${matKhau}</li>
      </ul>
      <p>Hợp đồng được đính kèm trong email này. Vui lòng kiểm tra và giữ lại bản sao.</p>
    `;

    await sendEmail(email, "Tài khoản & Hợp đồng chủ du thuyền", htmlContent, filePath, fileName);
    await unlinkAsync(filePath); // Xoá file sau khi gửi

    res.status(201).json({
      message: "Tạo tài khoản chủ du thuyền thành công.",
      chuDuThuyen: {
        id: data._id,
        name: data.name,
        email: data.email,
        phoneNumber: data.phoneNumber,
        address: data.address,
        role: data.role,
        thoiGianHopDongBatDau: data.thoiGianHopDongBatDau,
        thoiGianHopDongKetThuc: data.thoiGianHopDongKetThuc,
      },
    });
  } catch (error) {
    console.error("Lỗi tạo chủ du thuyền:", error);
    res.status(400).json({ message: error.message });
  }
};

export const updateChuDuThuyen = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID format." });
  }

  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: "No data provided for update." });
    }

    if (req.body.password) {
      req.body.password = await bcrypt.hash(req.body.password, 10);
    }

    let shouldSendUnlockEmail = false;

    if (req.body.thoiGianHopDongKetThuc) {
      const newEndDate = new Date(req.body.thoiGianHopDongKetThuc);
      const today = new Date();
      if (newEndDate > today) {
        req.body.isLocked = false;
        shouldSendUnlockEmail = true;
      }
    }

    const updatedUser = await ChuDuThuyen.findByIdAndUpdate(id, req.body, {
      new: true,
    });

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found." });
    }
    if (shouldSendUnlockEmail) {
      await DuThuyen.updateMany(
        { chuDuThuyenId: id },
        { isLocked: false }
      );

      const html = `
        <h3>THÔNG BÁO MỞ KHÓA TÀI KHOẢN</h3>
        <p>Kính gửi: <strong>${updatedUser.name || updatedUser.email}</strong></p>
        <p>Hợp đồng quản lý du thuyền của bạn đã được gia hạn đến ngày <b>${new Date(
          updatedUser.thoiGianHopDongKetThuc
        ).toLocaleDateString("vi-VN")}</b>.</p>
        <p>Tài khoản của bạn đã được mở khóa và có thể tiếp tục sử dụng hệ thống.</p>
        <br/>
        <p>Trân trọng,<br/>Hệ thống quản lý du thuyền</p>
      `;

      await sendEmail(
        updatedUser.email,
        "Thông báo mở khóa tài khoản",
        html
      );
    }

    res.json(updatedUser);
  } catch (error) {
    console.error("Error updating ChuDuThuyen:", error);
    res.status(400).json({ message: error.message });
  }
};

export const lockChuDuThuyen = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "ID không hợp lệ." });
  }

  try {
    const updated = await ChuDuThuyen.findByIdAndUpdate(
      id,
      { isLocked: true },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản." });
    }

    await DuThuyen.updateMany(
      { chuDuThuyenId: id },
      { isLocked: true }
    );

    res.json({
      message: "Tài khoản và các du thuyền đã bị khóa thành công.",
      chuDuThuyen: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        isLocked: updated.isLocked,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Lỗi máy chủ: " + error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    console.log("Bắt đầu changePassword cho ChuDuThuyen");

    const userId = req.userId; // middleware JWT phải set req.userId
    console.log("UserId lấy từ req.userId:", userId);

    const { newPassword } = req.body;
    console.log("Mật khẩu mới nhận được:", newPassword ? "[có]" : "[không có]");

    if (!newPassword || newPassword.length < 6) {
      console.log("Lỗi: Mật khẩu mới không hợp lệ hoặc quá ngắn");
      return res.status(400).json({ message: "Mật khẩu mới phải từ 6 ký tự trở lên." });
    }

    const user = await ChuDuThuyen.findById(userId);
    if (!user) {
      console.log(`Không tìm thấy ChuDuThuyen với ID: ${userId}`);
      return res.status(404).json({ message: "Người dùng không tồn tại." });
    }

    console.log("Tìm thấy ChuDuThuyen:", user.email);

    // Mã hóa mật khẩu mới
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    console.log("Mật khẩu đã được mã hóa");

    // Cập nhật mật khẩu và đặt isFirstLogin = false
    user.matKhau = hashedPassword;
    user.isFirstLogin = false; 
    await user.save();
    console.log("Cập nhật mật khẩu và isFirstLogin thành công");

    res.status(200).json({
      message: "Đổi mật khẩu thành công.",
      chuDuThuyen: {
        id: user._id,
        email: user.email,
        name: user.name,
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


export const autoLockExpiredYachtOwners = async () => {
  try {
    const today = new Date();

    // Tìm các chủ du thuyền đã hết hạn hợp đồng và chưa bị khóa
    const expiredOwners = await ChuDuThuyen.find({
      thoiGianHopDongKetThuc: { $lt: today },
      isLocked: false,
    });

    for (const owner of expiredOwners) {
      owner.isLocked = true;
      await owner.save();
      await DuThuyen.updateMany(
        { chuDuThuyenId: owner._id },
        { isLocked: true }
      );

      const html = `
        <h3>THÔNG BÁO HẾT HẠN HỢP ĐỒNG</h3>
        <p>Kính gửi: <strong>${owner.name}</strong></p>
        <p>Hợp đồng quản lý du thuyền của bạn đã hết hạn vào ngày <b>${new Date(
          owner.thoiGianHopDongKetThuc
        ).toLocaleDateString("vi-VN")}</b>.</p>
        <p>Tài khoản của bạn và toàn bộ du thuyền đã bị tạm khóa. Vui lòng liên hệ quản trị viên để gia hạn hợp đồng.</p>
        <br/>
        <p>Trân trọng,<br/>Hệ thống quản lý du thuyền</p>
      `;

      await sendEmail(owner.email, "Thông báo hết hạn hợp đồng", html);
    }

    return {
      message: `${expiredOwners.length} chủ du thuyền đã bị khóa cùng với các du thuyền của họ.`,
    };
  } catch (error) {
    console.error("Lỗi autoLockExpiredYachtOwners:", error);
    return {
      message: "Có lỗi xảy ra khi tự động khóa tài khoản.",
      error,
    };
  }
};
