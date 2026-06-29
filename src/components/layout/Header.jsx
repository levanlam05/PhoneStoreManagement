import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { getInitials, getRoleLabel } from "../../utils/security";

export default function Header() {
  const navigate = useNavigate();
  const { user, roles, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm w-full">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-slate-400">
          Khu vực quản trị
        </div>
        <div className="text-slate-700 font-semibold">Hệ thống quản lý cửa hàng</div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-end">
          <span className="text-sm font-bold text-slate-800">
            {user?.name ?? "Người dùng hệ thống"}
          </span>
          <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap justify-end">
            {roles.map((role) => (
              <span
                key={role}
                className="px-2 py-1 rounded-full bg-slate-100 border border-slate-200"
              >
                {getRoleLabel(role)}
              </span>
            ))}
          </div>
        </div>
        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold border border-indigo-200">
          {getInitials(user?.name)}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-700 transition-colors"
        >
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
