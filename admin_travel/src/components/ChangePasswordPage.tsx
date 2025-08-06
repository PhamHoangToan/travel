import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Config } from "../config";

const ChangePasswordPage: React.FC = () => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleChangePassword = async () => {
    setError(null);

    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp.");
      return;
    }

    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    let apiUrl = "";

    if (!token) {
      setError("Bạn chưa đăng nhập.");
      return;
    }

    // Xác định đường dẫn API dựa vào vai trò người dùng
    if (role === "hotelOwner") {
      apiUrl = `${Config.apichukhachsan}/change-password`;
    } else if (role === "yachtOwner") {
      apiUrl = `${Config.apiChuDuThuyen}/change-password`;
    } else if (role === "transportAgency") {
      apiUrl = `${Config.apiDonViVanChuyen}/change-password`;
    }
    else {
      setError("Không xác định được vai trò người dùng.");
      return;
    }

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Đổi mật khẩu thất bại.");
        return;
      }

      alert("Đổi mật khẩu thành công!");
      navigate("/", { replace: true });
    } catch (err) {
      setError("Lỗi máy chủ. Vui lòng thử lại sau.");
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
        <h2 className="text-2xl font-semibold mb-6 text-center text-gray-800">
          Đổi mật khẩu
        </h2>

        {error && (
          <div className="mb-4 text-red-600 text-center font-medium">
            {error}
          </div>
        )}

        <input
          type="password"
          placeholder="Mật khẩu mới"
          className="border border-gray-300 rounded px-4 py-2 mb-4 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <input
          type="password"
          placeholder="Nhập lại mật khẩu mới"
          className="border border-gray-300 rounded px-4 py-2 mb-6 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <button
          onClick={handleChangePassword}
          className="bg-blue-600 hover:bg-blue-700 transition-colors text-white font-semibold px-6 py-2 rounded w-full"
          disabled={!newPassword || !confirmPassword}
        >
          Đổi mật khẩu
        </button>
      </div>
    </div>
  );
};

export default ChangePasswordPage;
