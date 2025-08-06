import DatCar from "../model/DatCar.js";
import Car from "../model/Car.js";

import KhachHang from "../model/KhachHang.js";
import QRCode from "qrcode";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import axios from "axios";
import crypto from "crypto";
import { Buffer } from "buffer";

dotenv.config();

export const processMoMoPayment = async (req, res) => {
  try {
    const { orderId, totalPrice, email } = req.body;
    console.log(req.body); 

    if (!orderId || !totalPrice || !email || isNaN(totalPrice) || totalPrice <= 0) {
      return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    }

    const partnerCode = "MOMO";
    const accessKey = "F8BBA842ECF85";
    const secretKey = "K951B6PE1waDMi640xX08PD3vg6EkVlz";
    const requestId = `${orderId}-${Date.now()}`;
    const orderInfo = "Thanh toán vé cabin";
   const redirectUrl = "https://momo.vn/return";
const ipnUrl = "https://a8f3-113-23-114-201.ngrok-free.app/api/momo-payment/callback"; 
    const amount = Number(totalPrice);
    const extraData = Buffer.from(JSON.stringify({ email })).toString("base64");
    const requestType = "captureWallet";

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

    const { data } = await axios.post("https://test-payment.momo.vn/v2/gateway/api/create", requestBody);

    if (!data.payUrl) throw new Error(`Lỗi MoMo: ${JSON.stringify(data)}`);

    // Optional immediate callback for testing (mock production flow)
    const callbackReq = { body: { ...data, orderId, extraData } };
    const callbackRes = {
      json: (response) => console.log("Callback Response:", response),
      status: (statusCode) => ({
        json: (response) => console.log(`Callback Status ${statusCode}:`, response),
      }),
    };
    await handleMoMoCallback(callbackReq, callbackRes);

    return res.json({ payUrl: data.payUrl });
  } catch (error) {
    console.error("Lỗi thanh toán MoMo:", error.response?.data || error.message);
    return res.status(500).json({ error: "Lỗi xử lý thanh toán MoMo!", details: error.response?.data });
  }
};
export const handleMoMoCallback = async (req, res) => {
  try {
    const { orderId, resultCode, amount, extraData } = req.body;

    let email;

    if (extraData) {
      try {
        const decoded = Buffer.from(extraData, "base64").toString("utf-8");
        email = JSON.parse(decoded).email;
      } catch (err) {
        console.error("Lỗi giải mã extraData:", err);
      }
    }

    if (!orderId || !email) {
      console.error("Thiếu orderId hoặc email!", { orderId, email });
      return res.status(400).json({ success: false, message: "Thiếu orderId hoặc email!" });
    }

    const datCar = await DatCar.findById(orderId);
    if (!datCar) return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt xe!" });

    const car = await Car.findById(datCar.carId);
    // Nếu có lịch trình liên quan đến xe, hãy thay thế 'datCar.scheduleId' bằng ID đúng trong schema
    // nếu không có schedule thì bỏ dòng này

    if (!car /* || !schedule */) {
      return res.status(404).json({ success: false, message: "Không tìm thấy xe hoặc lịch trình!" });
    }

    if (resultCode === 0) {
      datCar.paymentStatus = "Paid";
      await datCar.save();

      const qrData = JSON.stringify({
        orderId,
        userEmail: email,
        carName: car.tenXe,
        // schedule: schedule?.moTa || "Không có",
        totalPrice: datCar.totalPrice,
        bookingDate: datCar.bookingDate,
      });

      const qrCodeBuffer = await QRCode.toBuffer(qrData);
      const qrCodeBase64 = `data:image/png;base64,${qrCodeBuffer.toString("base64")}`;

      const bookingInfo = {
        carName: car.tenXe,
        // schedule: schedule?.moTa || "Không có",
        bookingDate: new Date(datCar.bookingDate).toLocaleDateString("vi-VN"),
        guests: datCar.numberOfGuests,
        pickup: datCar.pickupLocation,
        dropoff: datCar.dropoffLocation,
        pickupDate: new Date(datCar.pickupDate).toLocaleDateString("vi-VN"),
        dropoffDate: new Date(datCar.dropoffDate).toLocaleDateString("vi-VN"),
      };

      await sendEmailWithQRCode(email, qrCodeBuffer, bookingInfo, {
        totalPrice: datCar.totalPrice,
      });

      return res.status(200).json({
        success: true,
        message: "Thanh toán thành công! Email đã được gửi.",
        qrCode: qrCodeBase64,
      });
    } else {
      datCar.paymentStatus = "Unpaid";
      await datCar.save();
      return res.json({ success: false, message: "Thanh toán thất bại hoặc bị hủy" });
    }
  } catch (error) {
    console.error("Lỗi xử lý callback:", error);
    return res.status(500).json({ message: "Lỗi xử lý callback MoMo!" });
  }
};

export const sendEmailWithQRCode = async (toEmail, qrCodeBuffer, bookingInfo, bookingDetails) => {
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
    subject: "Xác nhận đặt xe thành công & Mã QR của bạn",
    html: `
      <h2>Chúc mừng! Bạn đã đặt xe thành công 🚗</h2>
      <p>Thông tin đặt xe:</p>
      <ul>
        <li><strong>Tên xe:</strong> ${bookingInfo.carName}</li>
        <li><strong>Địa điểm đón:</strong> ${bookingInfo.pickup}</li>
        <li><strong>Địa điểm trả:</strong> ${bookingInfo.dropoff}</li>
        <li><strong>Ngày đón:</strong> ${bookingInfo.pickupDate}</li>
        <li><strong>Ngày trả:</strong> ${bookingInfo.dropoffDate}</li>
        <li><strong>Số khách:</strong> ${bookingInfo.guests}</li>
        <li><strong>Tổng tiền:</strong> ${bookingDetails.totalPrice.toLocaleString()} VNĐ</li>
      </ul>
      <p>Mã QR của bạn:</p>
      <img src="cid:qrcode" alt="QR Code" style="max-width: 200px;" />
      <p><strong>Nếu ảnh không hiển thị, vui lòng tải ảnh đính kèm bên dưới.</strong></p>
    `,
    attachments: [
      {
        filename: "qrcode.png",
        content: qrCodeBuffer,
        cid: "qrcode",
      },
    ],
  };

  await transporter.sendMail(mailOptions);
};
