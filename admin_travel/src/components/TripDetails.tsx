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
import { Config } from "../config";

const tabs = [
  { key: "daily", label: "Đơn theo ngày" },
  { key: "tour", label: "Đơn theo tour" },
  { key: "payment", label: "Doanh thu theo phương thức" },
];

const COLORS = ["#8884d8", "#82ca9d", "#ffc658", "#ff7f50"];

export default function TourBookingCharts() {
  const [tab, setTab] = useState("daily");
  const [dailyData, setDailyData] = useState([]);
  const [tourData, setTourData] = useState([]);
  const [paymentData, setPaymentData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");

      const res = await fetch(`${Config.apiURL}/tourBooking/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      setDailyData(data.daily || []);
      setTourData(data.byTour || []);
      setPaymentData(data.payment || []);
    };

    fetchData();
  }, []);

  const renderChart = () => {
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
      case "tour":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={tourData}>
              <XAxis dataKey="tourName" />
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
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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
