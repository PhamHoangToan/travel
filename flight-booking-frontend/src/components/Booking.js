import React, { useEffect, useState } from 'react';
import axios from 'axios';

const AdminBookingList = () => {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/bookings');
      // Lọc ra các booking có trạng thái pending
      const pendingBookings = response.data.filter(booking => booking.status === 'pending');
      setBookings(pendingBookings);
    } catch (error) {
      console.error('Lỗi khi tải danh sách đơn đặt vé:', error);
    }
  };

  const handleApproval = async (id, status) => {
    try {
      await axios.put(`http://localhost:5000/api/bookings/${id}/status`, { status });
      alert(`Đã cập nhật trạng thái đơn: ${status}`);
      fetchBookings();
    } catch (error) {
      console.error('Lỗi khi cập nhật trạng thái:', error);
      alert('Không thể cập nhật trạng thái đơn!');
    }
  };

  return (
    <div className="admin-booking-list">
      <h2>Danh sách đơn đặt vé đang chờ duyệt</h2>
      {bookings.length === 0 ? (
        <p>Không có đơn đặt vé nào đang chờ duyệt.</p>
      ) : (
        <table className="booking-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Khách hàng</th>
              <th>Chuyến bay</th>
              <th>Ngày đặt</th>
              <th>Số lượng vé</th>
              <th>Trạng thái</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map(booking => (
              <tr key={booking._id}>
                <td>{booking._id}</td>
                <td>{booking.passengerId?.name || 'Không rõ'}</td>
                <td>{booking.flightId?.maChuyenBay || 'Không rõ'}</td>
                <td>{new Date(booking.ngayDat).toLocaleString()}</td>
                <td>{booking.soLuongVe}</td>
                <td>{booking.status}</td>
                <td>
                  <button
                    className="approve-btn"
                    onClick={() => handleApproval(booking._id, 'approved')}
                  >
                    Duyệt
                  </button>
                  <button
                    className="reject-btn"
                    onClick={() => handleApproval(booking._id, 'rejected')}
                  >
                    Từ chối
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminBookingList;
