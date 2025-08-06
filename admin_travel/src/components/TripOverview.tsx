import React, { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { Config } from "../config";

interface Stats {
  total: number;
  confirmed?: number;
  pending?: number;
  cancelled?: number;
  completed?: number;
  revenue?:
    | number
    | {
        car: number;
        room: number;
        cabin: number;
        flight: number;
      };
}

export default function TripOverview() {
  const [stats, setStats] = useState<Stats>({
    total: 0,
    revenue: 0,
  });

  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const decoded: any = jwtDecode(token);
        const currentRole = decoded.role;
        setRole(currentRole);

        const endpoint =
          currentRole === "admin"
            ? "trip/stats"
            : currentRole === "transportAgency"
            ? "carBooking/stats"
            : currentRole === "yachtOwner"
            ? "cabinBooking/stats"
            : "roomBooking/stats";

        const res = await fetch(`${Config.apiURL}/${endpoint}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();
        setStats(data);
      } catch (error) {
        console.error("❌ Lỗi khi tải thống kê:", error);
      }
    };

    fetchStats();
  }, []);

  const percent = (count: number = 0) =>
    stats.total ? Math.round((count / stats.total) * 100) : 0;

  const getTitle = () => {
    switch (role) {
      case "admin":
        return "Tổng quan hệ thống";
      case "transportAgency":
        return "Đơn đặt xe";
      case "yachtOwner":
        return "Đơn đặt cabin";
      default:
        return "Đơn đặt phòng";
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow flex justify-between items-center w-full">
      <div className="p-4 bg-white shadow-md rounded-xl">
        <h2 className="text-2xl font-bold text-gray-800">{getTitle()}</h2>
        <p className="text-gray-500 mt-1">
          🧾 Tổng:{" "}
          <span className="font-semibold text-blue-600">{stats.total}</span> đơn
        </p>

        {role === "admin" && typeof stats.revenue === "object" && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center justify-between px-3 py-2 bg-blue-50 rounded-md shadow-sm">
              <span className="text-blue-700 font-medium">🚗 Doanh thu xe</span>
              <span className="text-blue-900 font-semibold">
                {stats.revenue.car.toLocaleString()} VNĐ
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 bg-green-50 rounded-md shadow-sm">
              <span className="text-green-700 font-medium">
                🏨 Doanh thu phòng
              </span>
              <span className="text-green-900 font-semibold">
                {stats.revenue.room.toLocaleString()} VNĐ
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 bg-yellow-50 rounded-md shadow-sm">
              <span className="text-yellow-700 font-medium">
                🛥️ Doanh thu cabin
              </span>
              <span className="text-yellow-900 font-semibold">
                {stats.revenue.cabin.toLocaleString()} VNĐ
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 bg-purple-50 rounded-md shadow-sm">
              <span className="text-purple-700 font-medium">
                ✈️ Doanh thu vé máy bay
              </span>
              <span className="text-purple-900 font-semibold">
                {stats.revenue.flight.toLocaleString()} VNĐ
              </span>
            </div>
          </div>
        )}
      </div>

      {role !== "admin" && (
        <div className="flex space-x-4">
          <div className="bg-blue-100 text-blue-600 px-4 py-2 rounded-full text-sm">
            {percent(stats.confirmed)}% Đã xác nhận
          </div>
          <div className="bg-yellow-100 text-yellow-600 px-4 py-2 rounded-full text-sm">
            {percent(stats.pending)}% Chờ xử lý
          </div>
          <div className="bg-red-100 text-red-600 px-4 py-2 rounded-full text-sm">
            {percent(stats.cancelled)}% Đã hủy
          </div>
          <div className="bg-green-100 text-green-600 px-4 py-2 rounded-full text-sm">
            {percent(stats.completed)}% Hoàn tất
          </div>
        </div>
      )}
    </div>
  );
}
