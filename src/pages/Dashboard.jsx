import React, { useEffect, useMemo, useRef } from "react";
import { useData } from "../contexts/DataContext";

const formatCurrency = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value || 0);

export default function Dashboard() {
  const { reports, loading, error } = useData();
  const chartRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const totalRevenue = useMemo(
    () => reports.revenue.reduce((sum, item) => sum + (item.amount || 0), 0),
    [reports.revenue],
  );

  const totalInventoryValue = useMemo(
    () => reports.inventory.reduce((sum, item) => sum + (item.value || 0), 0),
    [reports.inventory],
  );

  const totalProducts = useMemo(
    () => reports.inventory.reduce((sum, item) => sum + (item.stock || 0), 0),
    [reports.inventory],
  );

  const recentRevenue = useMemo(() => reports.revenue.slice(-6), [reports.revenue]);

  useEffect(() => {
    if (!chartRef.current || !window.Chart || recentRevenue.length === 0) {
      return;
    }

    const labels = recentRevenue.map((item) =>
      new Date(item.date).toLocaleDateString("vi-VN", {
        month: "short",
        year: "2-digit",
      }),
    );
    const dataPoints = recentRevenue.map((item) => item.amount || 0);

    if (!chartInstanceRef.current) {
      chartInstanceRef.current = new window.Chart(chartRef.current, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Doanh thu",
              data: dataPoints,
              backgroundColor: "rgba(79, 70, 229, 0.8)",
              borderColor: "#4f46e5",
              borderWidth: 1,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
        },
      });
      return;
    }

    chartInstanceRef.current.data.labels = labels;
    chartInstanceRef.current.data.datasets[0].data = dataPoints;
    chartInstanceRef.current.update();
  }, [recentRevenue]);

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900">Tổng quan</h2>
        <p className="mt-2 text-slate-500">
          Dữ liệu bảng điều khiển đang được lấy trực tiếp từ backend Java và MySQL.
        </p>
      </div>

      {loading && (
        <div className="py-12 text-center text-slate-500">Đang tải dữ liệu...</div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">Tổng doanh thu</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatCurrency(totalRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">Giá trị tồn kho</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatCurrency(totalInventoryValue)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">Tổng số lượng sản phẩm</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{totalProducts}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">Người dùng</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {reports.users.total}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                Doanh thu gần đây
              </h3>
              <div className="relative h-64">
                <canvas ref={chartRef} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                Tồn kho theo thương hiệu
              </h3>
              <div className="space-y-3">
                {reports.inventory.map((item) => (
                  <div
                    key={item.brand}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm font-medium text-slate-700">
                      {item.brand}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {item.stock}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
