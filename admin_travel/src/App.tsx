import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import AuthPage from "./components/AuthPage"; // trang đăng nhập
import AppLayout from "./components/AppLayout"; // dashboard layout
import ProtectedRoute from "./components/ProtectedRoute";
import ChangePasswordPage from "./components/ChangePasswordPage"; // ✅ import trang đổi mật khẩu

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        {/* Trang đăng nhập */}
        <Route path="/login" element={<AuthPage />} />

        {/* Trang đổi mật khẩu */}
        <Route path="/change-password" element={<ChangePasswordPage />} />

        {/* Bảo vệ toàn bộ phần còn lại */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        />

        {/* Bắt mọi đường dẫn không hợp lệ -> về login */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
};

export default App;
