
import Phong from "../model/Phong.js";
import QRCode from "qrcode";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import axios from "axios";
dotenv.config();
import crypto from "crypto";
import { Buffer } from "buffer";
import DonDatPhong from "../model/DonDatPhong.js";
import { KhachSan } from "../model/KhachSan.js";
import LoaiPhong from "../model/Loaiphong.js";

export const processMoMoPayment = async (req, res) => {
  console.log("Starting MoMo payment processing", {
    orderId: req.body.orderId,
    totalPrice: req.body.totalPrice,
    email: req.body.email,
  });

  try {
    const { orderId, totalPrice, email } = req.body;

    if (!orderId || !totalPrice || !email || isNaN(totalPrice) || totalPrice <= 0) {
      console.error("Invalid input data", { orderId, totalPrice, email });
      return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    }

    const partnerCode = "MOMO";
    const accessKey = "F8BBA842ECF85";
    const secretKey = "K951B6PE1waDMi640xX08PD3vg6EkVlz";
    const requestId = `${orderId}-${Date.now()}`;
    const orderInfo = "Thanh toán tiền phòng khách sạn";
    const redirectUrl = "https://momo.vn/return";
    const ipnUrl = "https://depot-consecutive-tackle-offshore.trycloudflare.com/api/momo-hotel-payment/callback";
    const amount = Number(totalPrice);
    const extraData = Buffer.from(JSON.stringify({ email })).toString("base64");
    const requestType = "captureWallet";

    console.log("Preparing MoMo payment request", { requestId, amount, orderInfo });

    const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
    const signature = crypto.createHmac("sha256", secretKey).update(rawSignature).digest("hex");

    const requestBody = {
      partnerCode,
      accessKey,
      requestId,
      amount,
      orderId,
      orderInfo,
      redirectUrl,
      ipnUrl,
      extraData,
      requestType,
      signature,
      lang: "vi",
    };

    console.log("Sending MoMo payment request", { requestBody });

    const { data } = await axios.post("https://test-payment.momo.vn/v2/gateway/api/create", requestBody);

    console.log("MoMo payment response", { response: data });


    console.log("[MoMo Payment] Lấy được phản hồi từ MoMo, mô phỏng gọi callback nội bộ");

    const fakeReq = {
      body: {
        orderId,
        resultCode: 0, // giả định thanh toán thành công
        extraData,
        message: "Thanh toán thành công (mô phỏng)",
      },
      headers: {},
    };

    const fakeRes = {
      status: (code) => ({
        json: (payload) => {
          console.log(`[Fake Callback Response - ${code}]`, payload);
          return payload;
        },
      }),
      json: (payload) => {
        console.log("[Fake Callback Response - 200]", payload);
        return payload;
      },
    };

    await handleMoMoCallback(fakeReq, fakeRes);

    return res.json({ payUrl: data.payUrl });
  } catch (error) {
    console.error("MoMo payment processing error", {
      error: error.message,
      details: error.response?.data,
    });
    return res.status(500).json({
      error: "Lỗi xử lý thanh toán MoMo!",
      details: error.response?.data,
    });
  }
};


export const handleMoMoCallback = async (req, res) => {
  console.log("Callback endpoint hit", { body: req.body, headers: req.headers, timestamp: new Date().toISOString() });
  console.log("Received MoMo callback", { callbackData: req.body });
  try {
    const { orderId, resultCode, extraData } = req.body;

    let email;
    try {
      email = JSON.parse(Buffer.from(extraData, "base64").toString()).email;
      console.log("Decoded extraData", { email });
    } catch (err) {
      console.error("Error decoding extraData", { error: err.message });
      return res.status(400).json({ success: false, message: "Không thể giải mã extraData" });
    }

    if (!orderId || !email) {
      console.error("Missing orderId or email in callback", { orderId, email });
      return res.status(400).json({ success: false, message: "Thiếu orderId hoặc email" });
    }

    console.log("Fetching booking details", { orderId });
    const donDatPhong = await DonDatPhong.findOne({ orderId });
    if (!donDatPhong) {
      console.error("Booking not found", { orderId });
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt phòng!" });
    }

    console.log("Fetching room details", { roomId: donDatPhong.roomId });
    const room = await Phong.findById(donDatPhong.roomId);
    if (!room) {
      console.error("Room not found", { roomId: donDatPhong.roomId });
      return res.status(404).json({ success: false, message: "Không tìm thấy phòng!" });
    }

    console.log("Fetching room type details", { roomType: donDatPhong.roomType });
    const loaiPhong = await LoaiPhong.findById(donDatPhong.roomType);
    if (!loaiPhong) {
      console.error("Room type not found", { roomType: donDatPhong.roomType });
      return res.status(404).json({ success: false, message: "Không tìm thấy loại phòng!" });
    }

    console.log("Fetching hotel details", { idks: room.idks });
    const khachSan = await KhachSan.findById(room.idks);
    if (!khachSan) {
      console.error("Hotel not found", { idks: room.idks });
      return res.status(404).json({ success: false, message: "Không tìm thấy khách sạn!" });
    }

    if (resultCode === 0) {
      console.log("Payment successful, updating booking status", { orderId, email });
      donDatPhong.paymentStatus = "paid";
      donDatPhong.email = email;
      await donDatPhong.save();
      console.log("Booking status updated", { orderId, paymentStatus: donDatPhong.paymentStatus });

      const qrData = JSON.stringify({
        orderId,
        roomId: room._id,
        email,
        totalPrice: donDatPhong.totalPrice,
        tenKS: khachSan.tenKS,
        TenLp: loaiPhong.TenLp,
        startDate: donDatPhong.startDate,
        endDate: donDatPhong.endDate,
      });

      console.log("Generating QR code", { qrData });
      const qrCodeBuffer = await QRCode.toBuffer(qrData);
      const qrCodeBase64 = `data:image/png;base64,${qrCodeBuffer.toString("base64")}`;
      console.log("QR code generated", { qrCodeLength: qrCodeBase64.length });

      const roomInfo = {
        tenKS: khachSan.tenKS,
        typeroom: loaiPhong.TenLp || "Unknown Room Type", // Fallback for missing TenLp
        tenPhong: room.tenPhong,
        startDate: new Date(donDatPhong.startDate).toLocaleDateString("vi-VN"),
        endDate: new Date(donDatPhong.endDate).toLocaleDateString("vi-VN"),
      };

      console.log("Sending email with QR code", { toEmail: email });
      await sendEmailWithQRCode(email, qrCodeBuffer, roomInfo, {
        totalPrice: donDatPhong.totalPrice,
      });
      console.log("Email sent successfully", { toEmail: email });

      console.log("Payment processing completed successfully", { orderId });
      return res.status(200).json({
        success: true,
        message: "Thanh toán thành công! Email đã được gửi.",
        qrCode: qrCodeBase64,
        room,
      });
    } else {
      console.warn("Payment failed or canceled", { orderId, resultCode, message: req.body.message });
      donDatPhong.paymentStatus = "failed";
      await donDatPhong.save();
      console.log("Booking status updated to failed", { orderId, paymentStatus: donDatPhong.paymentStatus });
      return res.json({ success: false, message: `Thanh toán thất bại hoặc bị hủy: ${req.body.message}` });
    }
  } catch (error) {
    console.error("Error handling MoMo callback", { error: error.message });
    return res.status(500).json({ message: "Lỗi xử lý callback MoMo!" });
  }
};

export const sendEmailWithQRCode = async (toEmail, qrCodeBuffer, roomInfo, bookingDetails) => {
  console.log("Preparing to send email", { toEmail, roomInfo });
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: toEmail,
    subject: "Xác nhận đặt phòng & Mã QR của bạn",
    html: `
      <h2>Chúc mừng! Bạn đã đặt phòng thành công 🏨</h2>
      <p>Thông tin đặt phòng:</p>
      <ul>
        <li><strong>Khách sạn:</strong> ${roomInfo.tenKS}</li>
        <li><strong>Loại phòng:</strong> ${roomInfo.typeroom}</li>
        <li><strong>Phòng số:</strong> ${roomInfo.tenPhong}</li>
        <li><strong>Ngày nhận phòng:</strong> ${roomInfo.startDate}</li>
        <li><strong>Ngày trả phòng:</strong> ${roomInfo.endDate}</li>
        <li><strong>Tổng tiền:</strong> ${bookingDetails.totalPrice} VNĐ</li>
      </ul>
      <p>Mã QR phòng của bạn:</p>
      <img src="cid:qrcode" alt="QR Code" style="max-width: 200px;" />
      <p><strong>Nếu ảnh không hiển thị, vui lòng xem ảnh đính kèm bên dưới.</strong></p>
    `,
    attachments: [
      {
        filename: "qrcode.png",
        content: qrCodeBuffer,
        cid: "qrcode",
      },
    ],
  };

  console.log("Sending email via nodemailer", { toEmail });
  await transporter.sendMail(mailOptions);
  console.log("Email sent successfully", { toEmail });
};
