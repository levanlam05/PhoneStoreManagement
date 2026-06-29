import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function ProtectedRoute({
  permissions = [],
  roles = [],
  fallbackPath = "/forbidden",
}) {
  const { loading, isAuthenticated, hasAnyPermission, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-100 text-slate-600">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const roleAllowed =
    roles.length === 0 || roles.some((role) => hasRole(role));
  const permissionAllowed = hasAnyPermission(permissions);

  if (!roleAllowed || !permissionAllowed) {
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}
