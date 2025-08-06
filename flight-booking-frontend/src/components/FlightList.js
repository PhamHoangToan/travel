import React, { useState, useEffect } from 'react';
import api from '../api';
import '../App.css'; // 👈 Thêm dòng này

const FlightList = () => {
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFlights = async () => {
      try {
        const response = await api.get('/flights');
        setFlights(response.data);
      } catch (err) {
        console.error('Lỗi khi tải chuyến bay', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFlights();
  }, []);

  if (loading) {
    return <p>Đang tải...</p>;
  }

  return (
    <div className="flight-list">
      <h2>Danh sách chuyến bay</h2>
      {flights.map((flight) => (
        <div key={flight._id} className="flight-item">
          <h3>Mã chuyến bay: {flight.maChuyenBay}</h3>
          <p><strong>Hãng:</strong> {flight.hangHangKhong}</p>
          <p><strong>Điểm đi:</strong> {flight.diemDi}</p>
          <p><strong>Điểm đến:</strong> {flight.diemDen}</p>
          <p><strong>Khởi hành:</strong> {new Date(flight.ngayGioKhoiHanh).toLocaleString()}</p>
          <p><strong>Thời gian bay:</strong> {flight.thoiGianBay} phút</p>
          <p><strong>Giá vé:</strong> {flight.giaVe.toLocaleString()} VND</p>
          <p><strong>Số ghế còn lại:</strong> {flight.soGheConLai}/{flight.tongSoGhe}</p>
          <p><strong>Trạng thái:</strong> {flight.trangThai}</p>
          <button className="btn-book">Đặt vé</button>
        </div>
      ))}
    </div>
  );
};

export default FlightList;
