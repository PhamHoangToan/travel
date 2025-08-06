import React from "react";
import { Navigate } from "react-router-dom";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const token = localStorage.getItem("token");

  // Nếu không có token => chuyển hướng đến login
  if (!token || token === "undefined" || token === "") {
    return <Navigate to="/login" replace />;
  }

  // Có token => cho vào dashboard
  return <>{children}</>;
};

export default ProtectedRoute;
