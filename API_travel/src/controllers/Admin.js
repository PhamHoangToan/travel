 // Import the Admin model
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from "validator";
import { Admin } from "../model/Admin";  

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

// Middleware phân quyền theo role
export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        const { role } = req.user;
        if (!allowedRoles.includes(role)) {
            return res.status(403).json({ message: "Access denied: insufficient permissions." });
        }
        next();
    };
};

// Đăng ký tài khoản Admin
export const registerAdmin = async (req, res) => {
    try {
        const { email, matKhau, hoten, role } = req.body;

        if (!email || !matKhau || !hoten) {
            return res.status(400).json({ message: "All fields are required." });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ message: "Invalid email format." });
        }

        const existingUser = await Admin.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "Email already exists." });
        }

        const hashedPassword = await bcrypt.hash(matKhau, 10);

        const newAdmin = new Admin({
            email,
            matKhau: hashedPassword,
            hoten,
            role: role || "admin", 
        });

        await newAdmin.save();
        res.status(201).json({ message: "User registered successfully." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Đăng nhập Admin
export const logiAdmin = async (req, res) => {
    try {
        const { email, matKhau } = req.body;

        if (!email || !matKhau) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(404).json({ message: "Email not found." });
        }

        const isPasswordValid = await bcrypt.compare(matKhau, admin.matKhau);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Incorrect password." });
        }

        const token = jwt.sign(
            { id: admin._id, role: admin.role },
            process.env.JWT_SECRET || "defaultsecret",
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful.",
            token,
            Admin: {
                id: admin._id,
                hoten: admin.hoten,
                email: admin.email,
                role: admin.role,
            },
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Lấy thông tin user hiện tại
export const getUserProfile = async (req, res) => {
    try {
        const { id } = req.user;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        const userProfile = await Admin.findById(id);
        if (!userProfile) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json(userProfile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Lấy toàn bộ admin
export const getAllAdmin = async (req, res) => {
    try {
        const data = await Admin.find();
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Lấy admin theo ID
export const getAdminById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid ObjectId format." });
        }

        const data = await Admin.findById(id);
        if (!data) return res.status(404).json({ message: "User not found." });

        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Thêm mới admin
export const addAdmin = async (req, res) => {
    try {
        const { email, matKhau, hoten, role } = req.body;

        if (!email || !matKhau || !hoten) {
            return res.status(400).json({ message: "All fields are required." });
        }

        const hashedPassword = await bcrypt.hash(matKhau, 10);
        const newAdmin = new Admin({
            email,
            matKhau: hashedPassword,
            hoten,
            role: role || "admin",
        });

        await newAdmin.save();
        res.status(201).json(newAdmin);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Cập nhật admin
export const updateAdmin = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid ID format." });
    }

    try {
        const updatedData = req.body;

        // Nếu có cập nhật mật khẩu thì mã hóa lại
        if (updatedData.matKhau) {
            updatedData.matKhau = await bcrypt.hash(updatedData.matKhau, 10);
        }

        const data = await Admin.findByIdAndUpdate(id, updatedData, { new: true });

        if (!data) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json(data);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Xóa admin
export const deleteAdmin = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid ID format." });
    }

    try {
        const data = await Admin.findByIdAndDelete(id);
        if (!data) return res.status(404).json({ message: "User not found." });

        res.json({ message: "User deleted successfully." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
