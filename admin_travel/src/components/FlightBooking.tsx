import React, { useEffect, useState } from "react";
import axios from "axios";
import { Config } from "../config";

interface FlightBooking {
  _id: string;
  tenKhachHang: string;
  maChuyenBay: string;
  hangBay: string;
  ngayBay: string;
  soGhe: string;
  gia: number;
  trangThai: string;
}

const FlightBookingList: React.FC = () => {
  const [flightBookings, setFlightBookings] = useState<FlightBooking[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFlightBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${Config.apiURL}/bookings`);

      if (response.data.success) {
        setFlightBookings(response.data.data);
      } else {
        setError("Không tìm thấy dữ liệu chuyến bay.");
      }
    } catch (err) {
      console.error("❌ Lỗi khi tải vé máy bay:", err);
      setError("Có lỗi xảy ra khi tải dữ liệu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlightBookings();
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString("vi-VN");
  };

  return (
    <div className="max-w-6xl mx-auto p-8 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-xl rounded-lg">
      <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">✈️ Danh sách vé máy bay đã đặt</h1>

      {loading ? (
        <div className="text-center text-lg text-gray-500">Đang tải...</div>
      ) : error ? (
        <div className="text-center text-lg text-red-500">{error}</div>
      ) : flightBookings.length === 0 ? (
        <div className="text-center text-lg text-gray-500">Không có vé máy bay nào.</div>
      ) : (
        <div className="overflow-x-auto shadow-2xl rounded-lg bg-white">
          <table className="min-w-full table-auto text-sm text-left text-gray-800">
            <thead className="bg-indigo-600 text-white">
              <tr>
                <th className="p-5 text-left">#</th>
                <th className="p-5 text-left">Khách hàng</th>
                <th className="p-5 text-left">Mã chuyến bay</th>
                <th className="p-5 text-left">Hãng</th>
                <th className="p-5 text-left">Ngày bay</th>
                <th className="p-5 text-left">Giá</th>
              </tr>
            </thead>
            <tbody>
              {flightBookings.map((booking, index) => (
                <tr
                  key={booking._id}
                  className="border-t hover:bg-indigo-50 transition-colors duration-300"
                >
                  <td className="p-5">{index + 1}</td>
                  <td className="p-5">{booking.tenKhachHang}</td>
                  <td className="p-5">{booking.maChuyenBay}</td>
                  <td className="p-5">{booking.hangBay}</td>
                  <td className="p-5">{formatDate(booking.ngayBay)}</td>
                  <td className="p-5 text-indigo-600">{booking.gia.toLocaleString("vi-VN")} đ</td>
                 
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default FlightBookingList;
