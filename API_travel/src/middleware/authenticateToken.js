import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();
export const authenticateToken = (req, res, next) => {
  const authHeader = req.header('Authorization');
  const token = authHeader?.split(' ')[1]; // optional chaining

  if (!token) {
    return res.status(401).json({ message: "Access denied. No token provided." });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET is not defined in .env file");
    return res.status(500).json({ message: "Server misconfiguration. JWT_SECRET missing." });
  }

  try {
    const decoded = jwt.verify(token, secret);
   req.user = {
      _id: decoded.userId || decoded.id, // ưu tiên lấy userId nếu có
      email: decoded.email,
    };
    console.log("Token decoded:", req.user);
// Gắn user vào request để sử dụng sau
    console.log("Token verified for user:", decoded);
    next();
  } catch (err) {
    console.error("Invalid token:", err.message);
    return res.status(403).json({ message: "Invalid or expired token." });
  }
};

export const verifyTokenAndRole = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Không có token xác thực' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    
    const allowedRoles = ['admin', 'hotelOwner', 'yachtOwner'];

    if (allowedRoles.includes(decoded.role)) {
      next();
    } else {
      return res.status(403).json({ error: 'Bạn không có quyền truy cập' });
    }
  } catch (err) {
    return res.status(403).json({ error: 'Token không hợp lệ' });
  }
};
export const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: "Không có token xác thực." });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id; // hoặc decoded.userId tùy payload token bạn tạo
    next();
  } catch (error) {
    console.error("Lỗi xác thực JWT:", error);
    return res.status(403).json({ message: "Token không hợp lệ hoặc hết hạn." });
  }
};

export const authenticateChuKhachSan = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Không có token xác thực." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "defaultsecret");

    if (decoded.role !== "hotelOwner") {
      return res.status(403).json({ message: "Không có quyền truy cập (hotelOwner)." });
    }

    req.user = decoded; // Gán decoded (chứa id và role) vào request
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token không hợp lệ hoặc hết hạn." });
  }
};
export const authenticateChuDuThuyen = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Không có token xác thực." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "defaultsecret");

    if (decoded.role !== "yachtOwner") {
      return res.status(403).json({ message: "Không có quyền truy cập (yachtOwner)." });
    }

    req.userId = decoded.id;// Gán thông tin user vào request
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token không hợp lệ hoặc hết hạn." });
  }
};

export const authenticateDonViVanChuyen = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Không có token xác thực." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "defaultsecret");

    if (decoded.role !== "transportAgency") {
      return res.status(403).json({ message: "Không có quyền truy cập (transportAgency)." });
    }

    req.userId = decoded.id; // Gán thông tin user vào request
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token không hợp lệ hoặc hết hạn." });
  }
};

export const auth = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Không được phép' });
  }

  const token = authHeader.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Lưu thông tin user (ví dụ: userId) vào request
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token không hợp lệ' });
  }
};