import React, { useMemo } from "react";
import { useData } from "../contexts/DataContext";

const formatCurrency = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

export default function Statistics() {
  const { users, products, orders, reports, loading } = useData();

  const stats = useMemo(
    () => [
      { label: "Tổng người dùng", value: users.length, icon: "fa-users" },
      {
        label: "Tổng số lượng sản phẩm",
        value: products.reduce((sum, item) => sum + Number(item.stock || 0), 0),
        icon: "fa-mobile-screen",
      },
      {
        label: "Doanh thu",
        value: formatCurrency(
          reports.revenue.reduce((sum, item) => sum + (item.amount || 0), 0),
        ),
        icon: "fa-sack-dollar",
      },
      { label: "Đơn hàng", value: orders.length, icon: "fa-receipt" },
    ],
    [orders.length, products, reports.revenue, users.length],
  );

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Thống kê hệ thống</h2>
          <p className="mt-2 text-slate-500">Số liệu được đồng bộ trực tiếp từ backend Java.</p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <i className={`fa-solid ${item.icon} text-xl`} />
            </div>
            <div>
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {loading ? "..." : item.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-slate-900">Trạng thái người dùng</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Hoạt động</span>
            <span className="font-semibold">{reports.users.active}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Chờ kích hoạt</span>
            <span className="font-semibold">{reports.users.pending}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Nhân sự quản trị</span>
            <span className="font-semibold">{reports.users.staff}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
