import React from "react";
import { useNavigate } from "react-router-dom";
import { Search, LogOut } from "lucide-react";

export default function Header() {
  const navigate = useNavigate();

  const role = localStorage.getItem("role");

  const userJson = localStorage.getItem("user");
  let user: any = null;

  try {
    user = userJson ? JSON.parse(userJson) : null;
  } catch (e) {
    console.error("Error parsing user from localStorage", e);
  }

  const username =
    role === "admin"
      ? user?.hoten || "Admin"
      : role === "hotelOwner"
      ? user?.hoten || "Chủ khách sạn"
      : role === "yachtOwner"
      ? user?.name || "Chủ du thuyền"
      : role === "transportAgency"
      ? user?.companyName || "Đơn vị vận chuyển"
      : user?.hoten || "Người dùng";

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login");
  };

  return (
    <header className="flex justify-between items-center bg-white px-6 py-4 shadow">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-semibold">Travels</h1>
        <button className="text-gray-400 hover:text-gray-600">
          <Search className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <span className="text-gray-800 font-medium">{username}</span>
        </div>
        <button
          onClick={handleLogout}
          className="text-gray-500 hover:text-red-500 transition"
          title="Đăng xuất"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
