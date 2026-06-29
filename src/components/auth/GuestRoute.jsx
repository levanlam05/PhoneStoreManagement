import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function GuestRoute() {
  const { loading, isAuthenticated, getDefaultRoute } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-100 text-slate-600">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultRoute()} replace />;
  }

  return <Outlet />;
}
