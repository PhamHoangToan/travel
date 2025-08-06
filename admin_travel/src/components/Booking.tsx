import React, { useEffect, useState } from "react";
import axios from "axios";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { Config } from "../config";

interface Booking {
  _id: string;
  tenKhachHang: string;
  tenKhachSan: string;
  tenPhong: string;
  tenLp: string;
  ngayDat: string;
  ngayTra: string;
  tongTien: number;
  trangThai: string;
  chuthich: string;
  services: { tenDichVu: string; gia: number }[];
  isRefunded?: boolean; // Add isRefunded to track refund status
}

const BookingList: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [selectedRejectId, setSelectedRejectId] = useState<string | null>(null);

  const API_URL = Config.apibooking;

  const fetchBookings = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Không tìm thấy token đăng nhập.");

      const response = await axios.get(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("📥 Raw bookings response:", response.data);

      const convertedData: Booking[] = response.data.data.map((item: any) => ({
        _id: item._id,
        tenKhachHang: item.user?.name || "Không rõ",
        tenKhachSan: item.hotel?.tenKS || "Không rõ",
        tenPhong: item.room?.tenPhong || "Không rõ",
        tenLp: item.roomType?.tenLp || "Không rõ",
        ngayDat: item.startDate,
        ngayTra: item.endDate,
        tongTien: item.totalPrice,
        chuthich: item.ghiChu || "",
        trangThai:
          item.status === "approved"
            ? "Đã xác nhận"
            : item.status === "pending"
            ? "Đang chờ"
            : "Từ chối",
        services: item.services || [],
        isRefunded: item.isRefunded || false, // Add isRefunded field
      }));

      setBookings(convertedData);
    } catch (err: any) {
      setError("Không thể tải danh sách đơn đặt phòng. Vui lòng thử lại!");
      console.error("❌ Lỗi khi fetch bookings:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const openRejectModal = (id: string) => {
    setSelectedRejectId(id);
    setRejectNote("");
    setShowRejectModal(true);
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("vi-VN");
  };

  const handleApprove = async (id: string) => {
    const confirm = window.confirm("Bạn có chắc chắn muốn duyệt đơn này?");
    if (!confirm) return;

    setActionLoading(id);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API_URL}/approve/${id}`,
        { ghiChu: "Đơn đã được duyệt!" },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      alert(response.data.message || "Đã duyệt đơn thành công!");

      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, trangThai: "Đã xác nhận" } : b))
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Có lỗi xảy ra!");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    setSelectedRejectId(id);
    setShowRejectModal(true);
  };

  const confirmReject = async () => {
    if (!rejectNote.trim()) {
      alert("Vui lòng nhập lý do từ chối!");
      return;
    }

    if (!selectedRejectId) return;

    setActionLoading(selectedRejectId);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API_URL}/reject/${selectedRejectId}`,
        { ghiChu: rejectNote },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      alert(response.data.message || "Từ chối thành công!");

      setBookings((prev) =>
        prev.map((b) =>
          b._id === selectedRejectId
            ? {
                ...b,
                trangThai: "Từ chối",
                chuthich: rejectNote,
                isRefunded: false,
              }
            : b
        )
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Có lỗi xảy ra!");
    } finally {
      setActionLoading(null);
      setShowRejectModal(false);
      setSelectedRejectId(null);
      setRejectNote("");
    }
  };

  const handleRefund = async (id: string) => {
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn hoàn tiền cho đơn này?"
    );
    if (!confirm) return;

    setActionLoading(id);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API_URL}/refund/${id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      alert(response.data.message || "Hoàn tiền thành công!");

      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, isRefunded: true } : b))
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Có lỗi khi hoàn tiền!");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-blue-50 to-blue-100 p-6">
      <div className="max-w-6xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
            📋 Danh sách đơn đặt phòng
          </h1>
          <button
            onClick={fetchBookings}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition"
          >
            <Loader2 className="w-4 h-4 animate-spin" /> Làm mới
          </button>
        </div>

        {loading && (
          <div className="flex justify-center items-center gap-2 text-blue-600 font-semibold mb-4">
            <Loader2 className="w-5 h-5 animate-spin" />
            Đang tải dữ liệu...
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 px-4 py-3 rounded-lg mb-4 shadow">
            {error}
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            Không có đơn đặt phòng nào.
          </div>
        )}

        {!loading && bookings.length > 0 && (
          <div className="overflow-x-auto rounded-lg shadow">
            <table className="min-w-full table-auto bg-white border-collapse">
              <thead className="bg-blue-600 text-white">
                <tr>
                  <th className="p-4 text-left">#</th>
                  <th className="p-4 text-left">Khách hàng</th>
                  <th className="p-4 text-left">Khách sạn</th>
                  <th className="p-4 text-left">Phòng</th>
                  <th className="p-4 text-left">Loại phòng</th>
                  <th className="p-4 text-left">Ngày nhận</th>
                  <th className="p-4 text-left">Ngày trả</th>
                  <th className="p-4 text-right">Tổng tiền</th>
                  <th className="p-4 text-center">Trạng thái</th>
                  <th className="p-4 text-center">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking, index) => (
                  <tr
                    key={booking._id}
                    className="border-t hover:bg-gray-50 transition cursor-pointer"
                    onClick={() => setSelectedBooking(booking)}
                  >
                    <td className="p-4">{index + 1}</td>
                    <td className="p-4">{booking.tenKhachHang}</td>
                    <td className="p-4">{booking.tenKhachSan}</td>
                    <td className="p-4">{booking.tenPhong}</td>
                    <td className="p-4">{booking.tenLp}</td>
                    <td className="p-4">{formatDate(booking.ngayDat)}</td>
                    <td className="p-4">{formatDate(booking.ngayTra)}</td>
                    <td className="p-4 text-right">
                      {booking.tongTien.toLocaleString("vi-VN") + " đ"}
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                          booking.trangThai === "Đã xác nhận"
                            ? "bg-green-100 text-green-700"
                            : booking.trangThai === "Đang chờ"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {booking.trangThai === "Đã xác nhận" && (
                          <CheckCircle className="w-4 h-4" />
                        )}
                        {booking.trangThai === "Từ chối" && (
                          <XCircle className="w-4 h-4" />
                        )}
                        {booking.trangThai}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      {booking.trangThai === "Đang chờ" ? (
                        <div className="flex justify-center items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApprove(booking._id);
                            }}
                            disabled={actionLoading === booking._id}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition disabled:opacity-50"
                          >
                            {actionLoading === booking._id
                              ? "Đang duyệt..."
                              : "Duyệt"}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openRejectModal(booking._id);
                            }}
                            disabled={actionLoading === booking._id}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition disabled:opacity-50"
                          >
                            {actionLoading === booking._id
                              ? "Đang xử lý..."
                              : "Từ chối"}
                          </button>
                        </div>
                      ) : booking.trangThai === "Từ chối" &&
                        !booking.isRefunded ? (
                        <div className="flex justify-center items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRefund(booking._id);
                            }}
                            disabled={actionLoading === booking._id}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition disabled:opacity-50"
                          >
                            {actionLoading === booking._id
                              ? "Đang hoàn tiền..."
                              : "Hoàn tiền"}
                          </button>
                        </div>
                      ) : booking.trangThai === "Từ chối" &&
                        booking.isRefunded ? (
                        <span className="text-green-600 italic">
                          Đã hoàn tiền
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">Không có</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Chi tiết đơn đặt phòng */}
            {selectedBooking && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-xl w-[500px] max-h-[80vh] overflow-y-auto relative shadow-lg">
                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="absolute top-2 right-3 text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                  <h2 className="text-xl font-bold mb-2">
                    📝 Chi tiết đơn đặt phòng
                  </h2>
                  <p>
                    <strong>Khách hàng:</strong> {selectedBooking.tenKhachHang}
                  </p>
                  <p>
                    <strong>Khách sạn:</strong> {selectedBooking.tenKhachSan}
                  </p>
                  <p>
                    <strong>Phòng:</strong> {selectedBooking.tenPhong}
                  </p>
                  <p>
                    <strong>Loại phòng:</strong> {selectedBooking.tenLp}
                  </p>
                  <p>
                    <strong>Chú thích:</strong> {selectedBooking.chuthich}
                  </p>
                  <p>
                    <strong>Ngày nhận:</strong>{" "}
                    {formatDate(selectedBooking.ngayDat)}
                  </p>
                  <p>
                    <strong>Ngày trả:</strong>{" "}
                    {formatDate(selectedBooking.ngayTra)}
                  </p>
                  <p>
                    <strong>Tổng tiền:</strong>{" "}
                    {selectedBooking.tongTien.toLocaleString("vi-VN")} đ
                  </p>
                  <p>
                    <strong>Trạng thái:</strong> {selectedBooking.trangThai}
                  </p>
                  {selectedBooking.isRefunded && (
                    <p>
                      <strong>Trạng thái hoàn tiền:</strong> Đã hoàn tiền
                    </p>
                  )}
                  <div className="mt-2">
                    <strong>Dịch vụ đã chọn:</strong>
                    <ul className="list-disc list-inside ml-4">
                      {selectedBooking.services.length > 0 ? (
                        selectedBooking.services.map((s, idx) => (
                          <li key={idx}>
                            {s.tenDichVu} - {s.gia.toLocaleString("vi-VN")} đ
                          </li>
                        ))
                      ) : (
                        <li className="text-gray-500">Không có dịch vụ</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Modal từ chối đơn đặt phòng */}
            {showRejectModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-xl w-[400px] shadow-lg">
                  <h3 className="text-lg font-bold mb-4">
                    Lý do từ chối đơn đặt phòng
                  </h3>
                  <textarea
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Nhập lý do từ chối..."
                    rows={4}
                    className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex justify-end gap-2 mt-4">
                    <button
                      onClick={confirmReject}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition"
                    >
                      Xác nhận
                    </button>
                    <button
                      onClick={() => setShowRejectModal(false)}
                      className="px-4 py-2 bg-gray-300 text-gray-800 rounded-lg shadow hover:bg-gray-400 transition"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingList;
