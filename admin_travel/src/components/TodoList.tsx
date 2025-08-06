import React, { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { Config } from "../config";

export default function TodoList() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchBookings = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      const decoded: any = jwtDecode(token);
      const currentRole = decoded.role;
      setRole(currentRole);

      // ✅ Thêm phân quyền cho yachtOwner
      const endpoint =
        currentRole === "transportAgency"
          ? "carBooking"
          : currentRole === "yachtOwner"
          ? "datveCabin"
          : "don-dat-phong";

      try {
        const res = await fetch(`${Config.apiURL}/${endpoint}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const result = await res.json();
        const data = Array.isArray(result) ? result : result.data;

        if (!Array.isArray(data)) {
          console.error("❌ Dữ liệu không phải là mảng:", data);
          setBookings([]);
          return;
        }

        const pendingBookings = data.filter(
          (b: any) => b.status?.toLowerCase?.() === "pending"
        );

        setBookings(pendingBookings);
      } catch (err) {
        console.error("❌ Lỗi khi fetch đơn đặt:", err);
        setBookings([]);
      }
    };

    fetchBookings();
  }, []);

  return (
    <div className="bg-white p-6 rounded-2xl shadow">
      <h3 className="text-lg font-bold mb-4">
        {role === "transportAgency"
          ? "Đơn đặt xe chờ xử lý"
          : role === "yachtOwner"
          ? "Đơn đặt cabin chờ xử lý"
          : "Đơn đặt phòng chờ xử lý"}
      </h3>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-gray-400">
            <th>#</th>
            <th>Khách hàng</th>
            <th>
              {role === "transportAgency"
                ? "Xe"
                : role === "yachtOwner"
                ? "Cabin"
                : "Phòng"}
            </th>
            <th>Thanh toán</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b: any, idx: number) => (
            <tr key={b._id} className="border-t hover:bg-gray-50">
              <td className="py-2">{idx + 1}</td>
              <td>
                {role === "transportAgency"
                  ? b.userId?.name || "Không rõ"
                  : role === "yachtOwner"
                  ? b.userId?.name || "Không rõ"
                  : b.user?.name || "Không rõ"}
              </td>
              <td>
                {role === "transportAgency"
                  ? b.carId?.tenXe || "?"
                  : role === "yachtOwner"
                  ? b.cabinId?.name || "?"
                  : b.room?.tenPhong || "?"}
              </td>
              <td>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    (b.paymentStatus?.toLowerCase?.() === "paid" ||
                      b.paymentStatus === "Paid")
                      ? "bg-green-100 text-green-600"
                      : "bg-yellow-100 text-yellow-600"
                  }`}
                >
                  {b.paymentStatus || "?"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
