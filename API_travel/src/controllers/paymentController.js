import QRCode from "qrcode";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import axios from "axios";
dotenv.config();
import mongoose from "mongoose";
import Flight from "../model/MayBay";
import crypto from "crypto";
import Booking from "../model/Booking"
import { Buffer } from "buffer";
export const processPayment = async (req, res) => {
    try {
        const { flightId, email, orderId, totalPrice, paymentMethod } = req.body;

        console.log("Nhận yêu cầu thanh toán:", req.body);

        if (!mongoose.Types.ObjectId.isValid(flightId)) {
            return res.status(400).json({ message: "flightId không hợp lệ!" });
        }

        // Tải thông tin chuyến bay từ MongoDB
        const flight = await Flight.findById(flightId);
        if (!flight) {
            return res.status(404).json({ message: "Không tìm thấy chuyến bay!" });
        }

        console.log("Thông tin chuyến bay từ DB:", flight);

        //  Nếu phương thức thanh toán là **MoMo**
        if (paymentMethod === "MoMo") {
            const payUrl = await processMoMoPayment(orderId, totalPrice);
            return res.json({ success: true, payUrl }); 
        }

        const qrCodeBuffer = await generateQRCode(orderId, flight, email, totalPrice);

        
        await sendEmailWithQRCode(email, qrCodeBuffer, flight, { totalPrice });

        return res.status(200).json({
            success: true,
            message: "Thanh toán thành công! Email đã được gửi.",
            qrCode: `data:image/png;base64,${qrCodeBuffer.toString("base64")}`,
            flight,
        });

    } catch (error) {
        console.error("Lỗi thanh toán:", error);
        return res.status(500).json({ message: "Lỗi server khi xử lý thanh toán!" });
    }
};

//  Tạo mã QR
const generateQRCode = async (orderId, flight, email, totalPrice) => {
    const qrData = JSON.stringify({
        orderId,
        flightId: flight._id,
        email,
        totalPrice,
        airline: flight.airlineName,
        departure: flight.departure,
        destination: flight.destination,
        departureTime: flight.departureTime,
        arrivalTime: flight.arrivalTime,
    });

    return await QRCode.toBuffer(qrData);
};

//  Xử lý thanh toán MoMo
export const processMoMoPayment = async (req, res) => {
    try {
        const { orderId, totalPrice, email } = req.body; 
        console.log(" Dữ liệu nhận từ frontend:", { orderId, totalPrice, email });
        if (!orderId || !totalPrice || !email || isNaN(totalPrice) || totalPrice <= 0) {
            return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
        }

        const partnerCode = "MOMO";
        const accessKey = "F8BBA842ECF85";
        const secretKey = "K951B6PE1waDMi640xX08PD3vg6EkVlz";
        const requestId = `${orderId}-${Date.now()}`;
        const orderInfo = "Thanh toán vé máy bay";
        const redirectUrl = "https://momo.vn/return";
        const ipnUrl = "https://a8f3-113-23-114-201.ngrok-free.app/api/momo-payment/callback"; 
        const amount = Number(totalPrice);
        const extraDataObj = { email };
        console.log(" ExtraData Object:", extraDataObj);
        const extraData = Buffer.from(JSON.stringify(extraDataObj)).toString("base64");
        console.log(" ExtraData Base64:", extraData);
        
        const requestType = "captureWallet";

        const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

        const signature = crypto.createHmac("sha256", secretKey).update(rawSignature).digest("hex");
        
        console.log("orderId:", orderId);
        console.log("totalPrice:", totalPrice);
        console.log("Computed Signature:", signature);
        console.log("Raw Signature String:", rawSignature);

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
            lang: "vi"
        };

        console.log(" Sending MoMo API Request:", requestBody);

        const { data } = await axios.post("https://test-payment.momo.vn/v2/gateway/api/create", requestBody);

        console.log(" MoMo API Response:", data);
        if (!data.payUrl) {
            throw new Error(`MoMo API trả về lỗi: ${JSON.stringify(data)}`);
        }
         // Gọi handleMoMoCallback 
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
        console.error(" Lỗi thanh toán MoMo:", error.response?.data || error.message);
        return res.status(500).json({ error: "Lỗi xử lý thanh toán MoMo!", details: error.response?.data });
    }
};

export const handleMoMoCallback = async (req, res) => {
    console.log("Nhận callback từ MoMo:", req.body);

    try {
        const { orderId, resultCode, message, amount, extraData } = req.body;
        console.log("orderId từ MoMo:", orderId);
        console.log("ExtraData từ MoMo:", extraData);

        let email = undefined;
        if (extraData) {
            try {
                // Giải mã base64 extraData
                const decodedData = Buffer.from(extraData, "base64").toString("utf-8");
                const parsedData = JSON.parse(decodedData);

                // Lấy email từ extraData
                email = parsedData.email;
                console.log("Email đã giải mã từ extraData:", email);
            } catch (err) {
                console.error("Lỗi giải mã extraData:", err);
                return res.status(400).json({ success: false, message: "Lỗi giải mã extraData!" });
            }
        }

        console.log("Email từ MoMo callback:", email);

        if (!email) {
            return res.status(400).json({ success: false, message: "Không có email trong callback!" });
        }

        if (!orderId) return res.status(400).json({ success: false, message: "Thiếu orderId trong callback!" });

        // 🔹 Tìm đơn hàng trong database
        const booking = await Booking.findOne({ bookingDetailsId: orderId });
        if (!booking) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng!" });

        const flight = await Flight.findById(booking.flightId);
        if (!flight) return res.status(404).json({ success: false, message: "Không tìm thấy chuyến bay!" });

        if (resultCode === 0) {
            console.log(`Thanh toán thành công! orderId: ${orderId}`);

            // 🔹 Cập nhật trạng thái thanh toán
            booking.paymentStatus = "PAID";
            booking.email = email;
            await booking.save();

            // 🔹 Tạo dữ liệu mã QR
            const qrData = JSON.stringify({
                orderId, flightId: flight._id, email, totalPrice: booking.totalPrice,
                airline: flight.airlineName, departure: flight.departure, destination: flight.destination,
                departureTime: flight.departureTime, arrivalTime: flight.arrivalTime
            });

            const qrCodeBuffer = await QRCode.toBuffer(qrData);
            const qrCodeBase64 = `data:image/png;base64,${qrCodeBuffer.toString("base64")}`;

            // 🔹 Chuẩn bị dữ liệu gửi email
            const flightInfo = {
                airline: flight.airlineName,
                flightNumber: `FLIGHT-${flight._id.toString().slice(-5)}`,
                departureDate: new Intl.DateTimeFormat("vi-VN").format(new Date(flight.departureTime)),
                departureTime: new Date(flight.departureTime).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }),
                origin: flight.departure,
                destination: flight.destination,
            };

            const bookingDetails = { totalPrice: booking.totalPrice };

            console.log(`Gửi email xác nhận đến ${email} cho chuyến bay ${flight.airlineName}`);
            await sendEmailWithQRCode(email, qrCodeBuffer, flightInfo, bookingDetails);

            return res.status(200).json({
                success: true,
                message: "Thanh toán thành công! Email đã được gửi.",
                qrCode: qrCodeBase64, // Gửi mã QR cho frontend
                flight,
            });

        } else {
            console.log("Thanh toán thất bại hoặc bị hủy!");
            booking.paymentStatus = "FAILED";
            await booking.save();

            return res.json({ success: false, message: "Thanh toán thất bại hoặc bị hủy" });
        }

    } catch (error) {
        console.error("Lỗi callback MoMo:", error);
        return res.status(500).json({ message: "Lỗi xử lý callback MoMo!" });
    }
};



export const sendEmailWithQRCode = async (toEmail, qrCodeBuffer, flightInfo, bookingDetails) => {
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
        subject: "Xác nhận đặt vé & Mã QR của bạn",
        html: `
            <h2>Chúc mừng! Bạn đã đặt vé thành công 🎉</h2>
            <p>Thông tin chuyến bay của bạn:</p>
            <ul>
                <li><strong>Hãng bay:</strong> ${flightInfo.airline}</li>
                <li><strong>Mã chuyến bay:</strong> ${flightInfo.flightNumber}</li>
                <li><strong>Ngày bay:</strong> ${flightInfo.departureDate}</li>
                <li><strong>Giờ khởi hành:</strong> ${flightInfo.departureTime}</li>
                <li><strong>Điểm đi:</strong> ${flightInfo.origin}</li>
                <li><strong>Điểm đến:</strong> ${flightInfo.destination}</li>
                <li><strong>Tổng tiền:</strong> ${bookingDetails.totalPrice * 27000} VNĐ</li>
            </ul>
            <p>Dưới đây là mã QR của bạn:</p>
            <img src="cid:qrcode" alt="QR Code" style="max-width: 200px;"/>
            <p><strong>Nếu ảnh không hiển thị, hãy tải xuống file đính kèm.</strong></p>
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

