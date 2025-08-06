import mongoose from "mongoose";
import Room from "../model/Phong.js";
import Cabin from "../model/Cabin.js";
import Car from "../model/Car.js";
import Flight from "../model/MayBay.js";
import Tour from "../model/Tour.js";
import TourBooking from "../model/TourBooking.js"; // Updated to use TourBooking
import { KhachHang as User } from "../model/KhachHang.js";
import QRCode from "qrcode";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import axios from "axios";
import crypto from "crypto";
import { Buffer } from "buffer";
import DonDatPhong from "../model/DonDatPhong.js";
import DatCar from "../model/DatCar.js";
import { DatVe } from "../model/DatVe.js";
import DatVeCabin from "../model/DatVeCabin.js";

dotenv.config();

export const processMoMoCheckout = async (req, res) => {
  try {
    console.log("[MoMo Checkout] Dữ liệu nhận được từ frontend:", req.body);
    const { orderId, userEmail, totalPrice, originalPrice, selectedItems } =
      req.body;

    if (
      !orderId ||
      !userEmail ||
      !totalPrice ||
      !originalPrice ||
      !selectedItems ||
      !Array.isArray(selectedItems)
    ) {
      return res.status(400).json({
        error:
          "Dữ liệu không hợp lệ: Thiếu orderId, userEmail, originalPrice, totalPrice hoặc selectedItems",
      });
    }

    if (
      isNaN(totalPrice) ||
      isNaN(originalPrice) ||
      totalPrice <= 0 ||
      originalPrice <= 0
    ) {
      return res.status(400).json({ error: "Tổng giá không hợp lệ" });
    }

    const user = await User.findOne({ email: userEmail });
    if (!user) {
      return res
        .status(404)
        .json({ error: "Không tìm thấy người dùng với email này" });
    }

    const selectedIds = selectedItems.map((item) => item.id);
    const rooms = await Room.find({ _id: { $in: selectedIds } });
    const cabins = await Cabin.find({ _id: { $in: selectedIds } });
    const cars = await Car.find({ _id: { $in: selectedIds } });
    const flights = await Flight.find({ _id: { $in: selectedIds } });
    const tours = await Tour.find({ _id: { $in: selectedIds } });

    const foundIds = [
      ...rooms.map((r) => r._id.toString()),
      ...cabins.map((c) => c._id.toString()),
      ...cars.map((c) => c._id.toString()),
      ...flights.map((f) => f._id.toString()),
      ...tours.map((t) => t._id.toString()),
    ];
    const invalidIds = selectedIds.filter((id) => !foundIds.includes(id));
    if (invalidIds.length > 0) {
      return res
        .status(400)
        .json({ error: `Các ID không hợp lệ: ${invalidIds.join(", ")}` });
    }

    let calculatedOriginalTotal = 0;
    for (const item of selectedItems) {
      const id = item.id;
      const adultCount = item.adultCount || item.quantity || 1;
      const childCount = item.childCount || 0;

      const room = rooms.find((r) => r._id.toString() === id);
      if (room) {
        calculatedOriginalTotal += room.gia;
        continue;
      }

      const cabin = cabins.find((c) => c._id.toString() === id);
      if (cabin) {
        calculatedOriginalTotal += cabin.price * (item.numberOfGuests || 1);
        continue;
      }

      const car = cars.find((c) => c._id.toString() === id);
      if (car) {
        calculatedOriginalTotal += car.price;
        continue;
      }

      const flight = flights.find((f) => f._id.toString() === id);
      if (flight) {
        calculatedOriginalTotal += flight.ticketPrice;
        continue;
      }

      const tour = tours.find((t) => t._id.toString() === id);
      if (tour) {
        calculatedOriginalTotal += tour.optionPrice * (adultCount + childCount);
        continue;
      }
    }

    if (Math.abs(calculatedOriginalTotal - originalPrice) > 0.01) {
      return res.status(400).json({
        error: `Tổng giá gốc không khớp. Dự kiến: ${calculatedOriginalTotal}, Nhận được: ${originalPrice}`,
      });
    }

    // Tạo extraData chuẩn để dùng callback
    const extraData = Buffer.from(
      JSON.stringify({ userEmail, selectedItems })
    ).toString("base64");

    const partnerCode = process.env.MOMO_PARTNER_CODE || "MOMO";
    const accessKey = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";
    const secretKey =
      process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";
    const requestId = `${orderId}-${Date.now()}`;
    const orderInfo = `Thanh toán đơn hàng #${orderId}`;
    const redirectUrl =
      process.env.MOMO_REDIRECT_URL || "https://momo.vn/return";
    const ipnUrl =
      process.env.MOMO_IPN_URL ||
      "https://yourdomain.ngrok-free.app/api/checkout/momo/callback";
    const amount = Math.round(totalPrice);
    const requestType = "captureWallet";

    const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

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

    const { data } = await axios.post(
      "https://test-payment.momo.vn/v2/gateway/api/create",
      requestBody
    );
    if (!data.payUrl) throw new Error(`Lỗi MoMo: ${JSON.stringify(data)}`);

    await handleMoMoCheckoutCallback(
      {
        body: {
          orderId,
          resultCode: 0,
          amount,
          extraData,
        },
      },
      {
        status: (code) => ({
          json: (data) => console.log(`[CALLBACK  ${code}]`, data),
        }),
        json: (data) => console.log("[CALLBACK ]", data),
      }
    );

    return res.status(200).json({ payUrl: data.payUrl });
  } catch (error) {
    console.error(
      "Lỗi thanh toán MoMo:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      error: "Lỗi xử lý thanh toán MoMo",
      details: error.response?.data || error.message,
    });
  }
};

export const handleMoMoCheckoutCallback = async (req, res) => {
  try {
    const { orderId, resultCode, amount, extraData } = req.body;

    if (!orderId || !extraData) {
      console.error("Thiếu orderId hoặc extraData:", { orderId, extraData });
      return res
        .status(400)
        .json({ success: false, message: "Thiếu orderId hoặc extraData" });
    }

    let userEmail, selectedItems;
    try {
      const decoded = Buffer.from(extraData, "base64").toString("utf-8");
      const parsed = JSON.parse(decoded);
      userEmail = parsed.userEmail;
      selectedItems = parsed.selectedItems;
    } catch (err) {
      console.error("Lỗi giải mã extraData:", err);
      return res
        .status(400)
        .json({ success: false, message: "Lỗi giải mã extraData" });
    }

    if (!userEmail || !selectedItems || !Array.isArray(selectedItems)) {
      console.error("Dữ liệu extraData không hợp lệ:", {
        userEmail,
        selectedItems,
      });
      return res
        .status(400)
        .json({ success: false, message: "Dữ liệu extraData không hợp lệ" });
    }

    const user = await User.findOne({ email: userEmail });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy người dùng" });
    }

    const selectedIds = selectedItems.map((item) => item.id);

    const rooms = await Room.find({ _id: { $in: selectedIds } });
    const cabins = await Cabin.find({ _id: { $in: selectedIds } });
    const cars = await Car.find({ _id: { $in: selectedIds } });
    const flights = await Flight.find({ _id: { $in: selectedIds } });
    const tours = await Tour.find({ _id: { $in: selectedIds } });

    const bookingInfo = {
      items: [],
      totalPrice: amount,
    };

    for (const item of selectedItems) {
      const {
        id,
        type,
        adultCount = 0,
        childCount = 0,
        price,
        optionTitle,
        totalPrice
      } = item;

      const common = {
         price: totalPrice,
        bookingDate: new Date().toLocaleDateString("vi-VN"),
      };

      if (type === "room") {
        const room = rooms.find((r) => r._id.toString() === id);
        if (room) {
          bookingInfo.items.push({
            type: "room",
             price: totalPrice || room.gia,
            name: room.tenPhong,
            ...common,
          });
        }
      } else if (type === "cabin") {
        const cabin = cabins.find((c) => c._id.toString() === id);
        if (cabin) {
          bookingInfo.items.push({
            type: "cabin",
            name: cabin.name,
            price: totalPrice || cabin.price,
            ...common,
          });
        }
      } else if (type === "car") {
        const car = cars.find((c) => c._id.toString() === id);
        if (car) {
           const selectedCarItem = selectedItems.find(item => item.type === "car" && item.id === car._id?.toString());
          bookingInfo.items.push({
            type: "car",
            name: car.tenXe,
            ...common,
            pickupLocation: car.diaDiemDon || "N/A",
            price: totalPrice || car.giaTheoNgay,
             dropoffLocation: selectedCarItem?.dropoffLocation || "N/A",
            pickupDate: car.ngayBatDau
              ? new Date(car.ngayBatDau).toLocaleDateString("vi-VN")
              : "N/A",
            dropoffDate: car.ngayKetThuc
              ? new Date(car.ngayKetThuc).toLocaleDateString("vi-VN")
              : "N/A",
          });
        }
      } else if (type === "flight") {
        const flight = flights.find((f) => f._id.toString() === id);
        if (flight) {
          bookingInfo.items.push({
            type: "flight",
            name: flight.airlineName,
            price: totalPrice || flight.ticketPrice,
            ...common,
          });
        }
      } else if (type === "tour") {
        const tour = tours.find((t) => t._id.toString() === id);
        if (tour) {
          bookingInfo.items.push({
            type: "tour",
            name: tour.tourName,
            ...common,
            optionTitle: optionTitle || tour.optionTitle || "N/A",
            startDate: tour.startDate
              ? new Date(tour.startDate).toLocaleDateString("vi-VN")
              : "N/A",
            departureLocation: tour.departureLocation || "N/A",
            adultCount,
            childCount,
          });
        }
      }
    }

    const qrData = JSON.stringify({
      orderId,
      userEmail,
      items: bookingInfo.items,
      totalPrice: amount,
    });

    const qrCodeBuffer = await QRCode.toBuffer(qrData);
    const qrCodeBase64 = `data:image/png;base64,${qrCodeBuffer.toString(
      "base64"
    )}`;

    await sendCheckoutEmailWithQRCode(userEmail, qrCodeBuffer, bookingInfo);

    await Promise.all([
      DonDatPhong.updateMany(
        { orderId, paymentStatus: "unpaid" },
        { $set: { paymentStatus: "paid" } }
      ),
      DatCar.updateMany(
        {
          carId: { $in: selectedIds },
          userId: user._id,
          paymentStatus: "Unpaid",
        },
        { $set: { paymentStatus: "Paid" } }
      ),
      DatVe.updateMany(
        {
          idChuyenBay: { $in: selectedIds },
          idKhachHang: user._id,
          trangThai: { $ne: "Đã thanh toán" },
        },
        { $set: { trangThai: "Đã thanh toán" } }
      ),
      DatVeCabin.updateMany(
        {
          cabinId: { $in: selectedIds },
          userId: user._id,
          paymentStatus: "Unpaid",
        },
        { $set: { paymentStatus: "Paid" } }
      ),
      await TourBooking.updateMany(
        {
          tourId: { $in: selectedIds },
          userId: user._id,
          paymentStatus: "Unpaid",
        },
        {
          $set: { paymentStatus: "Paid" },
        }
      ),
    ]);

    return res.status(200).json({
      success: true,
      message: "Thanh toán thành công! Email xác nhận đã được gửi.",
      qrCode: qrCodeBase64,
    });
  } catch (error) {
    console.error("Lỗi xử lý callback MoMo:", error);
    return res
      .status(500)
      .json({
        success: false,
        message: "Lỗi xử lý callback MoMo",
        details: error.message,
      });
  }
};
export const sendCheckoutEmailWithQRCode = async (
  toEmail,
  qrCodeBuffer,
  bookingInfo
) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  console.log("[sendCheckoutEmailWithQRCode] Booking Info:", bookingInfo);

  const itemsHtml = bookingInfo.items
    .map((item, index) => {
      console.log(`[Item ${index + 1}]`, item);

      const priceString =
        typeof item.price === "number"
          ? item.price.toLocaleString("vi-VN")
          : "Không xác định";

      let itemDetails = `
        <li><strong>${
          item.type === "room"
            ? "Phòng"
            : item.type === "cabin"
            ? "Cabin"
            : item.type === "car"
            ? "Xe"
            : item.type === "flight"
            ? "Chuyến bay"
            : "Tour"
        }</strong>: ${item.name || "Không rõ"}</li>
        <li><strong>Giá</strong>: ${priceString} VNĐ</li>
        <li><strong>Ngày đặt</strong>: ${item.bookingDate || "N/A"}</li>`;

      if (item.type === "car") {
        itemDetails += `
          <li><strong>Địa điểm đón</strong>: ${
            item.pickupLocation || "N/A"
          }</li>
          <li><strong>Địa điểm trả</strong>: ${
            item.dropoffLocation || "N/A"
          }</li>
          <li><strong>Ngày đón</strong>: ${item.pickupDate || "N/A"}</li>
          <li><strong>Ngày trả</strong>: ${item.dropoffDate || "N/A"}</li>`;
      } else if (item.type === "tour") {
        itemDetails += `
          <li><strong>Tùy chọn</strong>: ${item.optionTitle || "N/A"}</li>
          <li><strong>Ngày khởi hành</strong>: ${item.startDate || "N/A"}</li>
          <li><strong>Địa điểm khởi hành</strong>: ${
            item.departureLocation || "N/A"
          }</li>
          <li><strong>Số người lớn</strong>: ${item.adultCount ?? 0}</li>
          <li><strong>Số trẻ em</strong>: ${item.childCount ?? 0}</li>`;
      }

      return `<ul>${itemDetails}</ul>`;
    })
    .join("<br>");

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: toEmail,
    subject: "Xác nhận thanh toán đơn hàng thành công & Mã QR của bạn",
    html: `
      <h2>Chúc mừng! Bạn đã thanh toán đơn hàng thành công 🎉</h2>
      <p>Thông tin đơn hàng:</p>
      ${itemsHtml}
      <p><strong>Tổng tiền</strong>: ${bookingInfo.totalPrice.toLocaleString(
        "vi-VN"
      )} VNĐ</p>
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
  console.log("Email gửi thành công đến:", toEmail);
};
