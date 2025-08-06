import TourBooking from '../model/TourBooking.js';
import Tour from '../model/Tour.js';
import User from '../model/KhachHang.js';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import axios from 'axios';
import crypto from 'crypto';
import { Buffer } from 'buffer';

dotenv.config();

export const processMoMoPaymentTour = async (req, res) => {
  try {
    const {
      tourId,
      optionId,
      userId,
      email,
      adultCount,
      childCount,
      paymentMethod,
      totalAmount
    } = req.body;

    if (!tourId || !email || isNaN(totalAmount) || totalAmount <= 0) {
      return res.status(400).json({ error: 'Dữ liệu không hợp lệ' });
    }
    const newBooking = new TourBooking({
      tourId,
      optionId,
      userId,
      email,
      adultCount,
      childCount,
      paymentMethod,
      totalAmount,
      paymentStatus:'Unpaid'
    });

    const savedBooking = await newBooking.save();
    const orderId = savedBooking._id.toString(); 
    const partnerCode = 'MOMO';
    const accessKey = 'F8BBA842ECF85';
    const secretKey = 'K951B6PE1waDMi640xX08PD3vg6EkVlz';

    const requestId = orderId;
    const orderInfo = `Thanh toán tour ${tourId}`;
    const redirectUrl = 'https://momo.vn/return';
    const ipnUrl = `${process.env.SERVER_URL}/api/payment/momo-tour/callback`;
    const amount = Number(totalAmount);
    const extraData = Buffer.from(JSON.stringify({ email })).toString('base64');
    const requestType = 'captureWallet';

    const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
    const signature = crypto.createHmac('sha256', secretKey).update(rawSignature).digest('hex');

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
      lang: 'vi',
    };

    const { data } = await axios.post('https://test-payment.momo.vn/v2/gateway/api/create', requestBody);

    if (!data.payUrl) throw new Error(`Lỗi MoMo: ${JSON.stringify(data)}`);
    const callbackReq = {
      body: {
        orderId,
        resultCode: 0, 
        amount,
        extraData,
      },
    };

    const callbackRes = {
      status: (statusCode) => ({
        json: (response) => console.log(`Callback Status ${statusCode}:`, response),
      }),
      json: (response) => console.log("Callback Response:", response),
    };

    await handleMoMoTourCallback(callbackReq, callbackRes);

    return res.json({ payUrl: data.payUrl });
  } catch (error) {
    console.error('Lỗi thanh toán MoMo:', error.response?.data || error.message);
    return res.status(500).json({ error: 'Lỗi xử lý thanh toán MoMo!', details: error.response?.data });
  }
};

export const handleMoMoTourCallback = async (req, res) => {
  try {
    const { orderId, resultCode, amount, extraData } = req.body;

    let email;
    if (extraData) {
      try {
        const decoded = Buffer.from(extraData, 'base64').toString('utf-8');
        email = JSON.parse(decoded).email;
      } catch (err) {
        console.error('Lỗi giải mã extraData:', err);
      }
    }

    if (!orderId || !email) {
      return res.status(400).json({ success: false, message: 'Thiếu orderId hoặc email!' });
    }

    const booking = await TourBooking.findById(orderId).populate('tourId');
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt tour!' });

    if (resultCode === 0) {
      booking.paymentStatus = 'Paid';
      await booking.save();

      const qrData = JSON.stringify({
        orderId,
        userEmail: email,
        tour: booking.tourId?.tourName,
        totalAmount: booking.totalAmount,
        createdAt: booking.createdAt,
      });

      const qrCodeBuffer = await QRCode.toBuffer(qrData);
      const qrCodeBase64 = `data:image/png;base64,${qrCodeBuffer.toString('base64')}`;

      await sendTourQRCode(email, qrCodeBuffer, booking);

      return res.status(200).json({
        success: true,
        message: 'Thanh toán tour thành công! Email đã gửi mã QR.',
        qrCode: qrCodeBase64,
      });
    } else {
      booking.paymentStatus = 'Unpaid';
      await booking.save();
      return res.json({ success: false, message: 'Thanh toán thất bại hoặc hủy' });
    }
  } catch (error) {
    console.error('Lỗi callback MoMo tour:', error);
    return res.status(500).json({ message: 'Lỗi xử lý callback tour' });
  }
};

const sendTourQRCode = async (toEmail, qrCodeBuffer, booking) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: toEmail,
    subject: 'Xác nhận đặt tour & Mã QR',
    html: `
      <h2>Tour đã được thanh toán thành công ✅</h2>
      <p>Chi tiết đặt tour:</p>
      <ul>
        <li><strong>Tour:</strong> ${booking.tourId?.tourName}</li>
        <li><strong>Ngày:</strong> ${new Date(booking.createdAt).toLocaleDateString('vi-VN')}</li>
        <li><strong>Người lớn:</strong> ${booking.adultCount}</li>
        <li><strong>Trẻ em:</strong> ${booking.childCount}</li>
        <li><strong>Tổng tiền:</strong> ${booking.totalAmount} VNĐ</li>
      </ul>
      <p>Mã QR:</p>
      <img src="cid:qrcode" alt="QR Code" style="max-width: 200px;" />
    `,
    attachments: [
      {
        filename: 'qrcode.png',
        content: qrCodeBuffer,
        cid: 'qrcode',
      },
    ],
  };

  await transporter.sendMail(mailOptions);
};
