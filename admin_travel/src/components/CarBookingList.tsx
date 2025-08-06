import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Loader2,
  CheckCircle,
  XCircle,
  Calendar,
  Users,
  CreditCard,
  Smile,
  Frown,
  Clock,
  Check,
  X,
  Ban,
  Car,
  MapPin,
} from "lucide-react";
import { Config } from "../config";

interface CarBooking {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email?: string;
  };
  carId: {
    _id: string;
    tenXe: string;
  };
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  dropoffDate: string;
  numberOfGuests: number;
  totalPrice: number;
  originalPrice: number;
  discountPercentage: number;
  bookingDate: string;
  status: "Pending" | "Confirmed" | "Cancelled" | "Completed" | "Rejected";
  paymentStatus: "Unpaid" | "Paid" | "Refunded";
  specialRequest?: string;
  promoCode?: string;
  paymentMethod?: "Tiền mặt" | "Chuyển khoản ngân hàng" | "MoMo" | "VNPay";
}

const CarBookingList: React.FC = () => {
  const [bookings, setBookings] = useState<CarBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<CarBooking | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [selectedRejectId, setSelectedRejectId] = useState<string | null>(null);

  const API_URL = `${Config.apiURL}/carBooking`;

  const fetchBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Không tìm thấy token trong localStorage.");
      }

      let params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      if (searchQuery) {
        params.append("search", searchQuery);
      }

      const url = `${API_URL}?${params.toString()}`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        withCredentials: true,
      });

      setBookings(response.data);
    } catch (err: any) {
      setError("Không thể tải danh sách đơn đặt xe. Vui lòng thử lại!");
      console.error("❌ Lỗi khi fetch car bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [statusFilter, searchQuery]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleApprove = async (id: string) => {
    const confirm = window.confirm("Bạn có chắc chắn muốn xác nhận đơn đặt xe này?");
    if (!confirm) return;

    setActionLoading(id);
    try {
      const response = await axios.patch(
        `${API_URL}/${id}/approve`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      alert(response.data.message || "Đã xác nhận đơn thành công!");
      fetchBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || "Có lỗi xảy ra!");
    } finally {
      setActionLoading(null);
    }
  };

  const openRejectModal = (id: string) => {
    setSelectedRejectId(id);
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert("Vui lòng nhập lý do từ chối!");
      return;
    }

    if (!selectedRejectId) return;

    setActionLoading(selectedRejectId);
    try {
      const response = await axios.patch(
        `${API_URL}/${selectedRejectId}/reject`,
        { reason: rejectReason },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "application/json",
          },
        }
      );
      alert(response.data.message || "Đã từ chối đơn thành công!");
      fetchBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || "Có lỗi xảy ra!");
    } finally {
      setActionLoading(null);
      setShowRejectModal(false);
      setSelectedRejectId(null);
      setRejectReason("");
    }
  };

  const handleCancel = async (id: string) => {
    const confirm = window.confirm("Bạn có chắc chắn muốn hủy đơn đặt xe này?");
    if (!confirm) return;

    setActionLoading(id);
    try {
      const response = await axios.patch(
        `${API_URL}/${id}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      alert(response.data.message || "Đã hủy đơn thành công!");
      fetchBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || "Có lỗi xảy ra!");
    } finally {
      setActionLoading(null);
    }
  };

  const handlePaymentStatus = async (id: string, status: "Paid" | "Refunded") => {
    const action = status === "Paid" ? "xác nhận thanh toán" : "hoàn tiền";
    const confirmMessage =
      status === "Refunded"
        ? `Bạn có chắc chắn muốn hoàn tiền cho đơn này? Số tiền hoàn: ${bookings
            .find((b) => b._id === id)
            ?.totalPrice.toLocaleString("vi-VN")} đ`
        : `Bạn có chắc chắn muốn ${action} cho đơn này?`;
    const confirm = window.confirm(confirmMessage);
    if (!confirm) return;

    setActionLoading(id);
    try {
      const response = await axios.patch(
        `${API_URL}/${id}/payment-status`,
        { paymentStatus: status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "application/json",
          },
        }
      );
      alert(response.data.message || `Đã ${action} thành công!`);
      fetchBookings();
    } catch (err: any) {
      alert(err.response?.data?.error || `Có lỗi xảy ra khi ${action}!`);
      console.error(`❌ Lỗi khi ${action}:`, err);
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Confirmed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "Cancelled":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "Completed":
        return <Check className="w-4 h-4 text-blue-500" />;
      case "Rejected":
        return <Ban className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getPaymentStatusIcon = (status: string) => {
    switch (status) {
      case "Paid":
        return <Check className="w-4 h-4 text-green-500" />;
      case "Refunded":
        return <Ban className="w-4 h-4 text-yellow-500" />;
      default:
        return <X className="w-4 h-4 text-red-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-green-50 to-green-100 p-6">
      <div className="max-w-6xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
            <Car className="w-8 h-8 text-green-600" /> Quản lý Đặt Xe
          </h1>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative flex-grow">
              <input
                type="text"
                placeholder="Tìm kiếm theo tên khách hàng..."
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Pending">Đang chờ</option>
              <option value="Confirmed">Đã xác nhận</option>
              <option value="Cancelled">Đã hủy</option>
              <option value="Completed">Hoàn thành</option>
              <option value="Rejected">Đã từ chối</option>
            </select>

            <button
              onClick={fetchBookings}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition"
            >
              <Loader2 className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
          </div>
        </div>

        {loading && (
          <div className="flex justify-center items-center gap-2 text-green-600 font-semibold mb-4">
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
            Không có đơn đặt xe nào.
          </div>
        )}

        {!loading && bookings.length > 0 && (
          <div className="overflow-x-auto rounded-lg shadow">
            <table className="min-w-full table-auto bg-white border-collapse">
              <thead className="bg-green-600 text-white">
                <tr>
                  <th className="p-4 text-left">#</th>
                  <th className="p-4 text-left">Khách hàng</th>
                  <th className="p-4 text-left">Xe</th>
                  <th className="p-4 text-left">Ngày đón</th>
                  <th className="p-4 text-left">Ngày trả</th>
                  <th className="p-4 text-left">Số khách</th>
                  <th className="p-4 text-right">Tổng tiền</th>
                  <th className="p-4 text-center">Trạng thái</th>
                  <th className="p-4 text-center">Thanh toán</th>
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
                    <td className="p-4">
                      <div className="font-medium">{booking.userId.name}</div>
                      <div className="text-sm text-gray-500">
                        {booking.userId.email || "Không có email"}
                      </div>
                    </td>
                    <td className="p-4">{booking.carId.tenXe}</td>
                    <td className="p-4">{formatDate(booking.pickupDate)}</td>
                    <td className="p-4">{formatDate(booking.dropoffDate)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {booking.numberOfGuests}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-medium">
                        {booking.totalPrice.toLocaleString("vi-VN")} đ
                      </div>
                      {booking.discountPercentage > 0 && (
                        <div className="text-sm text-gray-500 line-through">
                          {booking.originalPrice.toLocaleString("vi-VN")} đ
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                          booking.status === "Confirmed"
                            ? "bg-green-100 text-green-700"
                            : booking.status === "Pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : booking.status === "Cancelled"
                            ? "bg-red-100 text-red-700"
                            : booking.status === "Rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {getStatusIcon(booking.status)}
                        {booking.status === "Pending" && "Đang chờ"}
                        {booking.status === "Confirmed" && "Đã xác nhận"}
                        {booking.status === "Cancelled" && "Đã hủy"}
                        {booking.status === "Completed" && "Hoàn thành"}
                        {booking.status === "Rejected" && "Đã từ chối"}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {getPaymentStatusIcon(booking.paymentStatus)}
                        {booking.paymentStatus === "Unpaid" && "Chưa thanh toán"}
                        {booking.paymentStatus === "Paid" && "Đã thanh toán"}
                        {booking.paymentStatus === "Refunded" && "Đã hoàn tiền"}
                      </div>
                      {booking.paymentMethod && (
                        <div className="text-xs mt-1 text-gray-500">
                          ({booking.paymentMethod})
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex flex-col gap-2">
                        {booking.status === "Pending" && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApprove(booking._id);
                              }}
                              disabled={actionLoading === booking._id}
                              className="px-3 py-1 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition disabled:opacity-50 text-sm"
                            >
                              {actionLoading === booking._id ? (
                                <Loader2 className="w-4 h-4 animate-spin inline" />
                              ) : (
                                "Xác nhận"
                              )}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openRejectModal(booking._id);
                              }}
                              disabled={actionLoading === booking._id}
                              className="px-3 py-1 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition disabled:opacity-50 text-sm"
                            >
                              {actionLoading === booking._id ? (
                                <Loader2 className="w-4 h-4 animate-spin inline" />
                              ) : (
                                "Từ chối"
                              )}
                            </button>
                          </>
                        )}
                        {booking.status === "Confirmed" && booking.paymentStatus === "Unpaid" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePaymentStatus(booking._id, "Paid");
                            }}
                            disabled={actionLoading === booking._id}
                            className="px-3 py-1 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition disabled:opacity-50 text-sm"
                          >
                            {actionLoading === booking._id ? (
                              <Loader2 className="w-4 h-4 animate-spin inline" />
                            ) : (
                              "Xác nhận thanh toán"
                            )}
                          </button>
                        )}
                        
                        {(booking.status === "Cancelled" || booking.status === "Rejected") &&
                          booking.paymentStatus === "Paid" && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePaymentStatus(booking._id, "Refunded");
                              }}
                              disabled={actionLoading === booking._id}
                              className="px-3 py-1 bg-yellow-600 text-white rounded-lg shadow hover:bg-yellow-700 transition disabled:opacity-50 text-sm"
                            >
                              {actionLoading === booking._id ? (
                                <Loader2 className="w-4 h-4 animate-spin inline" />
                              ) : (
                                "Hoàn tiền"
                              )}
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selectedBooking && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white p-6 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative shadow-lg">
                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl"
                  >
                    ×
                  </button>

                  <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                    <Car className="w-6 h-6 text-green-600" /> Chi tiết đơn đặt xe
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                       <Smile className="w-5 h-5" /> Thông tin khách hàng
                      </h3>
                      <p><strong>Tên:</strong> {selectedBooking.userId.name}</p>
                      {selectedBooking.userId.email && (
                        <p><strong>Email:</strong> {selectedBooking.userId.email}</p>
                      )}
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                        <Car className="w-5 h-5" /> Thông tin xe
                      </h3>
                      <p><strong>Tên xe:</strong> {selectedBooking.carId.tenXe}</p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                        <MapPin className="w-5 h-5" /> Chi tiết chuyến đi
                      </h3>
                      <p><strong>Địa điểm đón:</strong> {selectedBooking.pickupLocation}</p>
                      <p><strong>Địa điểm trả:</strong> {selectedBooking.dropoffLocation}</p>
                      <p><strong>Ngày đón:</strong> {formatDateTime(selectedBooking.pickupDate)}</p>
                      <p><strong>Ngày trả:</strong> {formatDateTime(selectedBooking.dropoffDate)}</p>
                      <p><strong>Số khách:</strong> {selectedBooking.numberOfGuests}</p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                        <CreditCard className="w-5 h-5" /> Thông tin thanh toán
                      </h3>
                      <p>
                        <strong>Tổng tiền:</strong> {selectedBooking.totalPrice.toLocaleString("vi-VN")} đ
                        {selectedBooking.discountPercentage > 0 && (
                          <span className="text-sm text-gray-500 ml-2">
                            (Giảm {selectedBooking.discountPercentage * 100}%)
                          </span>
                        )}
                      </p>
                      <p>
                        <strong>Trạng thái:</strong>
                        <span
                          className={`ml-2 px-2 py-1 rounded-full text-xs ${
                            selectedBooking.paymentStatus === "Paid"
                              ? "bg-green-100 text-green-800"
                              : selectedBooking.paymentStatus === "Unpaid"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {selectedBooking.paymentStatus === "Paid" && "Đã thanh toán"}
                          {selectedBooking.paymentStatus === "Unpaid" && "Chưa thanh toán"}
                          {selectedBooking.paymentStatus === "Refunded" && "Đã hoàn tiền"}
                        </span>
                      </p>
                      {selectedBooking.paymentMethod && (
                        <p><strong>Phương thức:</strong> {selectedBooking.paymentMethod}</p>
                      )}
                      {selectedBooking.promoCode && (
                        <p><strong>Mã khuyến mãi:</strong> {selectedBooking.promoCode}</p>
                      )}
                    </div>
                  </div>

                  {selectedBooking.specialRequest && (
                    <div className="bg-blue-50 p-4 rounded-lg mb-4">
                      <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                        <Frown className="w-5 h-5" /> Yêu cầu đặc biệt hoặc lý do từ chối
                      </h3>
                      <p className="whitespace-pre-line">{selectedBooking.specialRequest}</p>
                    </div>
                  )}

                  <div className="flex justify-between items-center mt-6 pt-4 border-t">
                    <div>
                      <p className="text-sm text-gray-500">
                        <strong>Ngày đặt:</strong> {formatDateTime(selectedBooking.bookingDate)}
                      </p>
                      <p className="text-sm text-gray-500">
                        <strong>Trạng thái:</strong>
                        <span
                          className={`ml-2 px-2 py-1 rounded-full ${
                            selectedBooking.status === "Confirmed"
                              ? "bg-green-100 text-green-800"
                              : selectedBooking.status === "Pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : selectedBooking.status === "Cancelled"
                              ? "bg-red-100 text-red-800"
                              : selectedBooking.status === "Rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {selectedBooking.status === "Pending" && "Đang chờ"}
                          {selectedBooking.status === "Confirmed" && "Đã xác nhận"}
                          {selectedBooking.status === "Cancelled" && "Đã hủy"}
                          {selectedBooking.status === "Completed" && "Hoàn thành"}
                          {selectedBooking.status === "Rejected" && "Đã từ chối"}
                        </span>
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedBooking(null)}
                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showRejectModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-xl w-[400px] shadow-lg">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <Frown className="w-5 h-5" /> Lý do từ chối đơn đặt xe
                  </h3>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Nhập lý do từ chối..."
                    rows={4}
                    className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <div className="flex justify-end gap-2 mt-4">
                    <button
                      onClick={handleReject}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition disabled:opacity-50"
                      disabled={actionLoading === selectedRejectId}
                    >
                      {actionLoading === selectedRejectId ? (
                        <Loader2 className="w-4 h-4 animate-spin inline" />
                      ) : (
                        "Xác nhận"
                      )}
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

export default CarBookingList;