import axios from "axios";
import Flight from "../model/MayBay";
import Booking from "../model/Booking" // Mô hình dữ liệu trong MongoDB
import mongoose from "mongoose";

// Function to get the access token
export const getAccessToken = async () => {
    try {
        const response = await axios.post(
            "https://test.api.amadeus.com/v1/security/oauth2/token",
            new URLSearchParams({
                grant_type: "client_credentials",
                client_id: "u7IJu1aamWaShkbeg7jV5IvlJlNZJ8wy",  // Replace with your clientId
                client_secret: "b7R0Vn6jteeJYLuC"  // Replace with your clientSecret
            }),
            {
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                }
            }
        );
        return response.data.access_token;  // Return the token
    } catch (error) {
        console.error("Lỗi lấy token:", error);
        throw new Error("Không thể lấy token Amadeus");
    }
};

// Function to search flights

export const bookFlight = async (req, res) => {
    try {
        let { flightId, passengers, totalPrice, flightInfo, bookingDetailsId } = req.body;

        if (!flightId) {
            return res.status(400).json({ message: "FlightId is required!" });
        }

        // Lấy thông tin chuyến bay từ hệ thống ngoài
        const response = await axios.get(`http://localhost:5000/api/flights/${flightInfo?.idflight}`);
        const flightData = response.data;
        if (!flightData) {
            return res.status(404).json({ message: "Không tìm thấy chuyến bay trong hệ thống ngoài!" });
        }

        // Kiểm tra xem chuyến bay đã có trong DB nội bộ chưa
        let flight = await Flight.findById(flightId);

        if (!flight) {
            const newFlight = new Flight({
                _id: flightData._id,
                idflight: flightData.idflight || flightInfo?.idflight || flightId,
                airlineName: flightData.hangHangKhong,
                departure: flightData.diemDi,
                destination: flightData.diemDen,
                departureTime: flightData.ngayGioKhoiHanh,
                arrivalTime: flightData.thoiGianBay,
                seatClass: "Economy",
                seatCount: flightData.tongSoGhe,
                ticketPrice: flightData.giaVe,
                flightStatus: flightData.trangThai,
                image: flightData.flightImage ?? "",
                seats: flightData.seats || [],
            });

            await newFlight.save();
            flight = newFlight;
            console.log("✅ Đã tạo mới chuyến bay:", flight._id);
        }

        console.log("📦 Đang tạo booking tổng thể...");
        const newBooking = new Booking({
            bookingDetailsId,
            flightId: flightId,
            passengers,
            totalPrice,
            bookingDate: new Date(),
        });

        await newBooking.save();

        res.status(200).json({
            message: "✅ Đặt vé thành công!",
            bookingId: newBooking._id,
            flightId: flightId,
            bookingDate: newBooking.bookingDate,
        });

    } catch (error) {
        console.error("❌ Lỗi khi đặt vé:", error);
        res.status(500).json({ message: error.message || "Lỗi server khi đặt vé!" });
    }
};


export async function searchFlights(req, res) {
    try {
        const { origin, destination, date } = req.query;

        if (!origin || !destination || !date) {
            return res.status(400).json({ error: "Thiếu tham số yêu cầu!" });
        }

        const response = await axios.get("https://test.api.amadeus.com/v2/shopping/flight-offers", {
            headers: {
                Authorization: `Bearer ${process.env.AMADEUS_ACCESS_TOKEN}`,
                Accept: "application/json"
            },
            params: {
                originLocationCode: origin,
                destinationLocationCode: destination,
                departureDate: date,
                adults: 1
            }
        });

        res.json(response.data);
    } catch (error) {
        console.error("Lỗi API Amadeus:", error.response?.data || error.message);
        res.status(error.response?.status || 500).json(error.response?.data || { error: "Lỗi hệ thống!" });
    }
}


export const getFlightById = async (req, res) => {
    try {
        let { flightId } = req.params;  // Dùng let để có thể gán lại
        console.log("Nhận yêu cầu lấy thông tin chuyến bay:", flightId);

        // Kiểm tra `flightId` có hợp lệ không
        if (!mongoose.Types.ObjectId.isValid(flightId)) {
            return res.status(400).json({ message: "flightId không hợp lệ!" });
        }

        // Chuyển `flightId` sang ObjectId
        const objectId = new mongoose.Types.ObjectId(flightId);

        // Tìm chuyến bay trong MongoDB
        const flight = await Flight.findById(objectId);

        if (!flight) {
            return res.status(404).json({ message: "Không tìm thấy chuyến bay!" });
        }

        console.log("Tìm thấy chuyến bay:", flight);
        res.status(200).json(flight);
    } catch (error) {
        console.error("Lỗi lấy thông tin chuyến bay:", error);
        res.status(500).json({ message: "Lỗi server khi lấy thông tin chuyến bay!" });
    }
};
