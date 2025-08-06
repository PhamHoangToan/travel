import { KhachHang } from "../model/KhachHang";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from "validator";
import Flight from "../model/MayBay";
import axios from 'axios';
import DichVuKhachSan from '../model/DichVu.js';
import crypto from "crypto";
import nodemailer from "nodemailer";
import { env } from "process";
import sendEmail from "../utils/sendEmail";
import { KhachHang } from "../model/KhachHang.js";
import DonDatPhong from "../model/DonDatPhong.js";
import DatVeCabin from "../model/DatVeCabin.js";
import Tour from "../model/Tour.js";
// Giả định bạn có model tương tự:
import DatCar from "../model/DatCar.js";
import Booking from "../model/Booking.js";


// Middleware for authenticating JWT token
 export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ message: "Token missing. Please log in." });
    }

 
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            console.error("JWT Verification Error:", err.message); 
            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({ message: "Token has expired. Please log in again." });
            }
            return res.status(401).json({ message: "Invalid token. Please log in again." });
        }
        req.user = { id: user.userId }; 

        next(); 
    });
};

// Register a new customer
export const registerKhachHang = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email format." });
    }

    const existingUser = await KhachHang.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const verifyToken = crypto.randomBytes(32).toString("hex");
    const verifyTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24h

    const newKhachHang = new KhachHang({
      name,
      email,
      password: hashedPassword,
      isVerified: false,
      verifyToken,
      verifyTokenExpires,
    });

    const html = `
  <h3>XÁC THỰC TÀI KHOẢN</h3>
  <p>Chào <strong>${name}</strong>,</p>
  <p>Thông tin đăng nhập của bạn như sau:</p>
  <ul>
    <li>Email: ${email}</li>
    <li>Mật khẩu: ${password}</li>
  </ul>
  <p>Nếu bạn không đăng ký tài khoản, hãy bỏ qua email này.</p>
`;


    try {
      await sendEmail(email, "Xác thực tài khoản", html);
    } catch (err) {
      console.error("Gửi email lỗi:", err);
      return res.status(500).json({ message: "Không thể gửi email xác thực. Vui lòng thử lại sau." });
    }

    await newKhachHang.save();

    res.status(201).json({ message: "Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản." });
  } catch (error) {
    console.error("Đăng ký lỗi:", error);
    res.status(500).json({ message: "Có lỗi xảy ra. Vui lòng thử lại." });
  }
};

// Login a customer
export const loginKhachHang = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const khachHang = await KhachHang.findOne({ email });
        if (!khachHang) {
            return res.status(404).json({ message: "Email not found." });
        }

        const isPasswordValid = await bcrypt.compare(password, khachHang.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Incorrect password." });
        }

        const token = jwt.sign(
           { userId: khachHang._id },
            process.env.JWT_SECRET || "defaultsecret",
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful.",
            token,
            khachHang: {
                id: khachHang._id,
                email: khachHang.email,
            },
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get authenticated user's profile
   export const getUserProfile = async (req, res) => {
    try {
        const { id: userIdFromToken } = req.user; // Đổi tên biến để tránh nhầm lẫn

        let objectId;

        if (!mongoose.Types.ObjectId.isValid(userIdFromToken)) {

            return res.status(400).json({ message: "Invalid user ID format from token." });
        }
        try {
            objectId = new mongoose.Types.ObjectId(userIdFromToken);
        } catch (err) {
            console.error("Error creating ObjectId from token ID:", err);
            return res.status(400).json({ message: "Could not create ObjectId from user ID." });
        }
        const userProfile = await KhachHang.findById(objectId); 

        if (!userProfile) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json(userProfile);
    } catch (error) {
        console.error("Error in getUserProfile:", error);
        res.status(500).json({ message: "An error occurred while fetching user profile." });
    }
};
// CRUD operations
export const getAllKhachHang = async (req, res) => {
    try {
        const data = await KhachHang.find();
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getKhachHangById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid ObjectId format." });
        }

        const data = await KhachHang.findById(id);
        if (!data) return res.status(404).json({ message: "User not found." });

        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const addKhachHang = async (req, res) => {
    try {
        const data = new KhachHang(req.body);
        await data.save();
        res.status(201).json(data);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const updateKhachHang = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid ID format." });
    }

    try {
        const data = await KhachHang.findByIdAndUpdate(id, req.body, { new: true });
        if (!data) return res.status(404).json({ message: "User not found." });

        res.json(data);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const deleteKhachHang = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid ID format." });
    }

    try {
        const data = await KhachHang.findByIdAndDelete(id);
        if (!data) return res.status(404).json({ message: "User not found." });

        res.json({ message: "User deleted successfully." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, cccd, sdt, ngaySinh } = req.body;

    // Find and update the customer
    const updatedKhachHang = await KhachHang.findByIdAndUpdate(
      id,
      {
        name: name || undefined,
        email: email || undefined,
        cccd: cccd || undefined,
        sdt: sdt || null,
        ngaySinh: ngaySinh ? new Date(ngaySinh) : undefined,
      },
      { new: true, runValidators: true }
    );

    if (!updatedKhachHang) {
      return res.status(404).json({ error: 'Khách hàng không tìm thấy' });
    }

    res.status(200).json(updatedKhachHang);
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ error: 'Lỗi server', message: error.message });
  }
};

export const addFavoriteRoom = async (req, res) => {
  const { id } = req.params; // ID của khách hàng
  const { phongId, startDate, endDate, services, note } = req.body;

  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: 'Không tìm thấy người dùng' });

    // Kiểm tra xem phòng đã có trong danh sách yêu thích chưa
    const exists = khachHang.favoriteRooms.some(
  (fav) => fav.phongId && fav.phongId.toString() === phongId
);


    if (!exists) {
      // Thêm vào danh sách với dữ liệu chi tiết
      khachHang.favoriteRooms.push({
        phongId,
        startDate,
        endDate,
        services,
        note,
      });
      await khachHang.save();
    }

    res.status(200).json({ message: 'Đã thêm vào yêu thích', favoriteRooms: khachHang.favoriteRooms });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi server', error: err.message });
  }
};
// DELETE /api/khachhang/:id/favorite/:phongId
export const removeFavoriteRoom = async (req, res) => {
  const { id, phongId } = req.params;
  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    khachHang.favoriteRooms = khachHang.favoriteRooms.filter(
      room => room.phongId.toString() !== phongId
    );

    await khachHang.save();

    res.status(200).json({ message: "Đã xóa khỏi yêu thích", favoriteRooms: khachHang.favoriteRooms });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};


export const getAllFavorites = async (req, res) => {
  const { id } = req.params;

  try {
    const khachHang = await KhachHang.findById(id)
      .populate({
        path: "favoriteRooms.phongId",
        model: "Phong",
      })
      .populate({
        path: "favoriteRooms.services",
        model: "DichVuKhachSan",
      })
      .populate("favoriteCabins")
      .populate("favoriteCars")
      .populate("favoriteFlights")
      .populate({
        path: "cartTours.tourId",
        model: "Tour",
      })
      .populate({
        path: "cartTours.optionId",
        model: "TourOption",
      });

    if (!khachHang) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    res.status(200).json({
  rooms: khachHang.favoriteRooms,
  cabins: khachHang.favoriteCabins,
  cars: khachHang.favoriteCars,
  flights: khachHang.favoriteFlights,
  tours: khachHang.cartTours.map((item) => {
    const tour = item.tourId?.toObject?.() || {};
    if (!tour._id) return null;

    return {
      ...tour,
      optionId: item.optionId?._id || null,
      optionTitle: item.optionId?.title || null,
      optionPrice: item.optionId?.price || null,
      quantity: item.quantity || 1,
      adultCount: item.adultCount || 0,
    childCount: item.childCount || 0,
    };
  }).filter(Boolean), // Loại bỏ tour null nếu có
});

  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};

// POST /api/khachhang/:id/favorite-cabin/:cabinId
export const addFavoriteCabin = async (req, res) => {
  const { id, cabinId } = req.params;
  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    if (!khachHang.favoriteCabins.includes(cabinId)) {
      khachHang.favoriteCabins.push(cabinId);
      await khachHang.save();
    }

    res.status(200).json({ message: "Đã thêm cabin vào yêu thích", favoriteCabins: khachHang.favoriteCabins });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};

// DELETE /api/khachhang/:id/favorite-cabin/:cabinId
export const removeFavoriteCabin = async (req, res) => {
  const { id, cabinId } = req.params;
  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    khachHang.favoriteCabins = khachHang.favoriteCabins.filter(
      c => c.toString() !== cabinId
    );
    await khachHang.save();

    res.status(200).json({ message: "Đã xoá cabin khỏi yêu thích", favoriteCabins: khachHang.favoriteCabins });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};
// POST /api/khachhang/:id/favorite-car/:carId
export const addFavoriteCar = async (req, res) => {
  const { id, carId } = req.params;
  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    if (!khachHang.favoriteCars?.includes(carId)) {
      khachHang.favoriteCars = khachHang.favoriteCars || [];
      khachHang.favoriteCars.push(carId);
      await khachHang.save();
    }

    res.status(200).json({ message: "Đã thêm xe vào yêu thích", favoriteCars: khachHang.favoriteCars });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};

// DELETE /api/khachhang/:id/favorite-car/:carId
export const removeFavoriteCar = async (req, res) => {
  const { id, carId } = req.params;
  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    khachHang.favoriteCars = khachHang.favoriteCars?.filter(c => c.toString() !== carId) || [];
    await khachHang.save();

    res.status(200).json({ message: "Đã xoá xe khỏi yêu thích", favoriteCars: khachHang.favoriteCars });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};


export const addFavoriteFlight = async (req, res) => {
  try {
    const { id } = req.params; // userId
    const { flightId, selectedSeat = [], selectedSeatDetail = [] } = req.body;

    if (!id || !flightId) {
      return res.status(400).json({ message: "userId and flightId are required!" });
    }

    // Lấy dữ liệu chuyến bay từ API ngoài (giả lập)
    const response = await axios.get(`http://localhost:5000/api/flights/${flightId}`);
    const flightData = response.data;

    if (!flightData) {
      return res.status(404).json({ message: "Không tìm thấy chuyến bay từ API ngoài!" });
    }

    let flight = await Flight.findOne({ idflight: flightId });

    if (!flight) {
      // Chuyến bay chưa tồn tại => tạo mới
      flight = new Flight({
        idflight: flightId,
        airlineName: flightData.airlineName || flightData.hangHangKhong || "Unknown Airline",
        departure: flightData.departure || flightData.diemDi || "Unknown",
        destination: flightData.destination || flightData.diemDen || "Unknown",
        departureTime: flightData.departureTime || flightData.ngayGioKhoiHanh || Date.now(),
        arrivalTime: flightData.thoiGianBay || Date.now(),
        seatClass: flightData.seatClass || "Economy",
        seatCount: flightData.seatCount || flightData.tongSoGhe || 0,
        ticketPrice: flightData.ticketPrice || flightData.giaVe || 0,
        flightStatus: flightData.flightStatus || flightData.trangThai || "Scheduled",
        image: flightData.image || flightData.flightImage || "",
        seats: flightData.seats || [],
        selectedSeat: selectedSeat || [],
        selectedSeatDetail: selectedSeatDetail || [],
      });

      await flight.save();
    } else {
      // Chuyến bay đã tồn tại => cập nhật danh sách ghế
      const currentSeats = flight.selectedSeat || [];
      const currentSeatDetails = flight.selectedSeatDetail || [];

      // Gộp ghế mới vào danh sách không trùng lặp
      const newSeats = Array.from(new Set([...currentSeats, ...selectedSeat]));
      flight.selectedSeat = newSeats;

      // Gộp chi tiết ghế mới không trùng (dựa theo seatNumber)
      const seatMap = new Map();
      currentSeatDetails.forEach(seat => seatMap.set(seat.seatNumber, seat));
      selectedSeatDetail.forEach(seat => seatMap.set(seat.seatNumber, seat));
      flight.selectedSeatDetail = Array.from(seatMap.values());

      await flight.save();
    }

    // Lấy người dùng
    const user = await KhachHang.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng!" });
    }

    // Kiểm tra xem đã có chuyến bay trong danh sách favorite chưa
    const isAlreadyFavorite = user.favoriteFlights.some(
      fid => fid.toString() === flight._id.toString()
    );

    if (!isAlreadyFavorite) {
      user.favoriteFlights.push(flight._id);
      await user.save();
    }

    res.status(200).json({
      message: "Đã thêm chuyến bay và ghế vào giỏ hàng thành công",
      flight,
    });
  } catch (error) {
    console.error("Lỗi khi thêm chuyến bay vào giỏ hàng:", error);
    res.status(500).json({
      message: "Lỗi server khi thêm chuyến bay vào giỏ hàng",
      error: error.message,
    });
  }
};


// Xóa chuyến bay khỏi danh sách yêu thích
export const removeFavoriteFlight = async (req, res) => {
  try {
    const { id, flightId } = req.params;

    if (!id || !flightId) {
      return res.status(400).json({ message: "userId and flightId are required!" });
    }
    const flight = await Flight.findOne({ idflight: flightId });
    if (!flight) {
      return res.status(404).json({ message: "Không tìm thấy chuyến bay trong cơ sở dữ liệu!" });
    }

    const user = await KhachHang.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng!" });
    }
    const flightIndex = user.favoriteFlights.findIndex(
      (fid) => fid.toString() === flight._id.toString()
    );
    if (flightIndex === -1) {
      return res.status(400).json({ message: "Chuyến bay không có trong danh sách yêu thích!" });
    }
    user.favoriteFlights.splice(flightIndex, 1);
    await user.save();
    flight.selectedSeat = [];
    flight.selectedSeatDetail = [];
    await flight.save();

    res.status(200).json({ message: 'Đã xóa chuyến bay khỏi yêu thích và xoá toàn bộ ghế đã chọn' });
  } catch (error) {
    console.error('Lỗi khi xóa chuyến bay yêu thích và ghế:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// Lấy danh sách chuyến bay yêu thích
export const getFavoriteFlights = async (req, res) => {
  try {
    const { id } = req.params; // Lấy userId từ URL

    // Kiểm tra nếu id là hợp lệ
    if (!id) {
      return res.status(400).json({ message: "userId is required!" });
    }

    const user = await KhachHang.findById(id).populate('favoriteFlights');
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng!" });
    }

    res.status(200).json({ favoriteFlights: user.favoriteFlights });
  } catch (error) {
    console.error('Error fetching favorite flights:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

export const addTourToCart = async (req, res) => {
  console.log("Data:", req.body);
  const { id, tourId, optionId } = req.params;
  const { quantity, adultCount, childCount, price } = req.body; 

  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    khachHang.cartTours = khachHang.cartTours || [];

    const existedItem = khachHang.cartTours.find(
      (item) =>
        item.tourId.toString() === tourId &&
        item.optionId.toString() === optionId
    );

    if (existedItem) {
      existedItem.quantity += quantity || 1;
      existedItem.adultCount += adultCount || 0;
      existedItem.childCount += childCount || 0;
      existedItem.price += price || 0;
    } else {
      khachHang.cartTours.push({
        tourId,
        optionId,
        quantity: quantity || 1,
        adultCount: adultCount || 0,
        childCount: childCount || 0,
        price: price || 0,
      });
    }

    await khachHang.save();

    res.status(200).json({
      message: "Đã thêm tour vào giỏ hàng",
      cart: khachHang.cartTours,
    });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};

// DELETE /api/khachhang/:id/cart-tour/:tourId/:optionId
export const removeTourFromCart = async (req, res) => {
  const { id, tourId, optionId } = req.params;
  try {
    const khachHang = await KhachHang.findById(id);
    if (!khachHang) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    khachHang.cartTours = khachHang.cartTours?.filter(
      (item) => !(item.tourId.toString() === tourId && item.optionId.toString() === optionId)
    ) || [];

    await khachHang.save();
    res.status(200).json({ message: "Đã xoá tour khỏi giỏ hàng", cart: khachHang.cartTours });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err.message });
  }
};



export const removeSeatFromCartFlight = async (req, res) => {
  try {
    const { id, flightId } = req.params;
    const { seatNumbers } = req.body;

    if (!seatNumbers || !Array.isArray(seatNumbers)) {
      return res.status(400).json({ message: "Danh sách seatNumbers không hợp lệ!" });
    }

    const user = await KhachHang.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng!" });
    }

    const flight = await Flight.findOne({ idflight: flightId });
    if (!flight) {
      return res.status(404).json({ message: "Không tìm thấy chuyến bay!" });
    }

    // Xoá seat khỏi selectedSeat
    flight.selectedSeat = flight.selectedSeat.filter(seat => !seatNumbers.includes(seat));

    // Xoá seat khỏi selectedSeatDetail nếu có
    if (flight.selectedSeatDetail) {
      flight.selectedSeatDetail = flight.selectedSeatDetail.filter(
        (seat) => !seatNumbers.includes(seat.seatNumber)
      );
    }

    await flight.save();

    return res.status(200).json({
      message: "Đã xoá ghế khỏi chuyến bay yêu thích!",
      updatedSeats: flight.selectedSeat,
    });
  } catch (error) {
    console.error("Lỗi khi xoá ghế khỏi yêu thích:", error);
    return res.status(500).json({ message: "Lỗi server", error: error.message });
  }
};





export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await KhachHang.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "Email không tồn tại." });
    }

    // Tạo mã OTP gồm 6 chữ số
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetPasswordToken = otpCode;
    user.resetPasswordExpires = Date.now() + 5 * 60 * 1000; // Hiệu lực 5 phút
    await user.save();

    // Cấu hình email
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });

    const mailOptions = {
      to: user.email,
      from: env.SMTP_USER,
      subject: "Mã xác thực đặt lại mật khẩu",
      html: `
        <p>Bạn đã yêu cầu đặt lại mật khẩu.</p>
        <p>Mã xác thực của bạn là: <strong style="font-size: 18px;">${otpCode}</strong></p>
        <p>Mã có hiệu lực trong 5 phút.</p>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({ message: "Mã xác thực đã được gửi qua email." });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server", error: err });
  }
};


export const resetPassword = async (req, res) => {
  const { otpCode, newPassword } = req.body;

  console.log("== [RESET PASSWORD] ==");
  console.log("OTP nhận được từ client:", otpCode);
  console.log("Thời gian hiện tại:", new Date().toISOString());

  try {
    const user = await KhachHang.findOne({
      resetPasswordToken: String(otpCode),
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      console.log("Không tìm thấy user với OTP hợp lệ hoặc mã đã hết hạn.");

      // Kiểm tra user tồn tại với OTP nhưng hết hạn
      const userCheck = await KhachHang.findOne({
        resetPasswordToken: String(otpCode),
      });

      if (userCheck) {
        console.log("Mã OTP đã hết hạn.");
        console.log("resetPasswordExpires:", userCheck.resetPasswordExpires.toISOString());
        console.log("Hiện tại:", new Date().toISOString());
      } else {
        console.log("Không tìm thấy user với mã OTP:", otpCode);
      }

      return res.status(400).json({ message: "Mã xác thực không hợp lệ hoặc đã hết hạn." });
    }

    console.log("Tìm thấy user:", user.email);
    console.log("Mã hợp lệ, tiến hành hash và cập nhật mật khẩu...");

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    console.log(" Mật khẩu đã được cập nhật thành công cho:", user.email);
    return res.json({ message: "Đặt lại mật khẩu thành công." });
  } catch (err) {
    console.error(" Lỗi server khi reset mật khẩu:", err);
    return res.status(500).json({ message: "Lỗi server", error: err });
  }
};


export const validateCart = async (req, res) => {
  try {
    const userId = req.params.userId;
    const user = await KhachHang.findById(userId)
      .populate("favoriteRooms.phongId")
      .populate("favoriteCabins")
      .populate("favoriteCars")
      .populate("favoriteFlights")
      .populate("cartTours.tourId")
      .populate("cartTours.optionId");

    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    const unavailable = {
      rooms: [],
      cabins: [],
      cars: [],
      flights: [],
      tours: []
    };

    // 📦 Check Favorite Rooms
    for (const fav of user.favoriteRooms) {
      const { phongId, startDate, endDate } = fav;
      if (!phongId || !startDate || !endDate) continue;

      const booked = await DonDatPhong.findOne({
        roomId: phongId._id,
        status: { $in: ["pending", "approved"] },
        $or: [
          { startDate: { $lte: endDate }, endDate: { $gte: startDate } }
        ]
      });

      if (booked) {
        console.log(`Phòng đã được đặt: ${phongId._id}`);
        unavailable.rooms.push({
          roomId: phongId._id,
          roomName: phongId.tenPhong || "Phòng",
          startDate, endDate
        });
      }
    }

    // 🚢 Check Favorite Cabins
    for (const cabin of user.favoriteCabins) {
      const hasBooked = await DatVeCabin.findOne({
        cabinId: cabin._id,
        status: { $in: ["Pending", "Confirmed"] }
      });

      if (hasBooked) {
        console.log(`Cabin đã được đặt: ${cabin._id}`);
        unavailable.cabins.push({
          cabinId: cabin._id,
          name: cabin.name
        });
      }
    }

    // 🚗 Check Favorite Cars
    for (const car of user.favoriteCars) {
      const isBooked = await DatCar.findOne({
        carId: car._id,
        status: { $in: ["Pending", "Confirmed"] }
      });

      if (isBooked) {
        console.log(`Xe đã được đặt: ${car._id}`);
        unavailable.cars.push({
          carId: car._id,
          name: car.name || "Xe"
        });
      }
    }

    // 🛫 Check Favorite Flights
    for (const flight of user.favoriteFlights) {
      const isTaken = await Booking.findOne({
        flightId: flight._id,
        status: { $in: ["Pending", "Confirmed"] }
      });

      if (isTaken) {
        console.log(`Chuyến bay đã được đặt: ${flight._id}`);
        unavailable.flights.push({
          flightId: flight._id,
          name: flight.flightNumber || "Chuyến bay"
        });
      }
    }

    // 🧳 Check Cart Tours
    for (const tour of user.cartTours) {
      const tourDoc = tour.tourId;
      if (!tourDoc || tour.quantity > tourDoc.availableSlots) {
        console.log(`Tour không khả dụng: ${tourDoc?._id}`);
        unavailable.tours.push({
          tourId: tourDoc?._id,
          name: tourDoc?.tourName,
          reason: "Số lượng đặt vượt quá chỗ trống"
        });
      }
    }

    console.log("Unavailable items:", unavailable);

    res.status(200).json({ unavailable });
  } catch (error) {
    console.error("Lỗi kiểm tra favorite:", error);
    res.status(500).json({ message: "Lỗi server" });
  }
};
