import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { jwtDecode } from "jwt-decode";
import { Config } from "../config";

interface MyJwtPayload {
  id: string;
  role: string;
  iat?: number;
  exp?: number;
}

const COLORS = ["#8884d8", "#82ca9d", "#ffc658", "#ff7f50"];

export default function BookingStatsChart() {
  const [role, setRole] = useState<string | null>(null);
  const [tab, setTab] = useState("daily");
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [groupData, setGroupData] = useState<any[]>([]);
  const [paymentData, setPaymentData] = useState<any[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const decoded = jwtDecode<MyJwtPayload>(token);
    const currentRole = decoded.role;
    setRole(currentRole);

    let endpoint = "";
    switch (currentRole) {
      case "transportAgency":
        endpoint = "tourBooking/stats";
        break;
      case "yachtOwner":
        endpoint = "cabinBooking/stats";
        break;
      case "admin":
        endpoint = "flightBooking/stats";
        break;
      default:
        endpoint = "roomBooking/stats";
        break;
    }

    fetch(`${Config.apiURL}/${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setDailyData(data.daily || []);
        setGroupData(
          currentRole === "transportAgency"
            ? data.byTour || []
            : currentRole === "yachtOwner"
            ? data.byCabin || []
            : currentRole === "admin"
            ? data.byFlight || []
            : data.byRoom || []
        );
        setPaymentData(data.payment || []);
      })
      .catch((err) => console.error("❌ Error fetching stats:", err));
  }, []);

  const getTabs = () => {
    if (!role) return [];
    return [
      { key: "daily", label: "Đơn theo ngày" },
      {
        key: "group",
        label:
          role === "transportAgency"
            ? "Đơn theo tour"
            : role === "yachtOwner"
            ? "Đơn theo cabin"
            : role === "admin"
            ? "Đơn theo chuyến bay"
            : "Đơn theo phòng",
      },
      { key: "payment", label: "Doanh thu theo phương thức" },
    ];
  };

  const renderChart = () => {
    if (!role) return null;

    let dataKey = "roomName";
    if (role === "transportAgency") dataKey = "tourName";
    else if (role === "yachtOwner") dataKey = "cabinName";
    else if (role === "admin") dataKey = "flightName";

    switch (tab) {
      case "daily":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dailyData}>
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="total" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        );

      case "group":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={groupData}>
              <XAxis dataKey={dataKey} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="total" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        );

      case "payment":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={paymentData}
                dataKey="total"
                nameKey="method"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {paymentData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  const tabs = getTabs();

  return (
    <div className="bg-white rounded-2xl shadow p-6">
      <div className="flex space-x-4 mb-4 border-b">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 font-medium ${
              tab === t.key
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-blue-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="w-full h-[300px]">{renderChart()}</div>
    </div>
  );
}
