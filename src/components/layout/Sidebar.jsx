import React from "react";
import { NavLink } from "react-router-dom";
import { BACKOFFICE_ROLES, PERMISSIONS, ROLES } from "../../utils/security";
import { useAuth } from "../../contexts/AuthContext";

const menuItems = [
  {
    to: "/admin/dashboard",
    label: "Tổng quan",
    icon: "fa-compass-drafting",
    permissions: [PERMISSIONS.DASHBOARD_VIEW],
    roles: BACKOFFICE_ROLES,
  },
  {
    to: "/admin/statistics",
    label: "Kho & vận hành",
    icon: "fa-warehouse",
    permissions: [PERMISSIONS.INVENTORY_VIEW],
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.INVENTORY],
  },
  {
    to: "/admin/employees",
    label: "Nhân sự",
    icon: "fa-users-gear",
    permissions: [PERMISSIONS.STAFF_VIEW],
    roles: [ROLES.ADMIN, ROLES.MANAGER],
  },
  {
    to: "/admin/users",
    label: "Tài khoản",
    icon: "fa-user-shield",
    permissions: [
      PERMISSIONS.USER_CREATE,
      PERMISSIONS.USER_UPDATE,
      PERMISSIONS.USER_DELETE,
    ],
    roles: [ROLES.ADMIN],
  },
  {
    to: "/admin/customers",
    label: "Khách hàng",
    icon: "fa-address-book",
    permissions: [PERMISSIONS.CUSTOMER_VIEW],
    roles: [ROLES.ADMIN, ROLES.SALES],
  },
  {
    to: "/admin/products",
    label: "Sản phẩm",
    icon: "fa-mobile-screen-button",
    permissions: [PERMISSIONS.PRODUCT_VIEW],
    roles: BACKOFFICE_ROLES,
  },
  {
    to: "/admin/orders",
    label: "Đơn hàng",
    icon: "fa-receipt",
    permissions: [PERMISSIONS.ORDER_VIEW],
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALES],
  },
  {
    to: "/admin/reports",
    label: "Báo cáo",
    icon: "fa-chart-column",
    permissions: [PERMISSIONS.REPORT_SALES_VIEW, PERMISSIONS.REPORT_FINANCE_VIEW],
    roles: [ROLES.ADMIN, ROLES.MANAGER],
  },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { hasAnyPermission, hasRole, roles } = useAuth();

  const visibleItems = menuItems.filter(
    (item) =>
      item.permissions.some((permission) => hasAnyPermission([permission])) ||
      item.roles.some((role) => hasRole(role)),
  );

  const baseWidth = collapsed ? "w-20" : "w-72";
  const roleLabel =
    roles
      .map((role) => ({
        ADMIN: "Quản trị",
        MANAGER: "Quản lý",
        SALES: "Bán hàng",
        INVENTORY: "Kho",
      })[role])
      .filter(Boolean)
      .at(0) || "Nhân sự";

  return (
    <aside
      className={`${baseWidth} flex h-screen shrink-0 flex-col bg-slate-950 text-white shadow-2xl transition-all duration-300`}
    >
      <div className="flex h-20 items-center justify-between border-b border-slate-800 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300">
            <i className="fa-solid fa-store" />
          </div>
          {!collapsed && (
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-slate-500">
                {roleLabel}
              </div>
              <h1 className="text-lg font-bold text-white">
                Mobile Store Center
              </h1>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="rounded-xl bg-slate-800 p-2 transition-colors hover:bg-slate-700"
        >
          <i
            className={`fa-solid ${
              collapsed ? "fa-chevron-right" : "fa-chevron-left"
            } text-slate-200`}
          />
        </button>
      </div>

      <nav className="flex-1 space-y-2 px-4 py-6">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              isActive
                ? "flex items-center gap-3 rounded-2xl bg-emerald-500 px-4 py-3 text-white shadow-lg shadow-emerald-900/30"
                : "flex items-center gap-3 rounded-2xl px-4 py-3 text-slate-300 transition-all hover:bg-slate-900 hover:text-white"
            }
          >
            <i className={`fa-solid ${item.icon} w-5 shrink-0 text-center`} />
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
