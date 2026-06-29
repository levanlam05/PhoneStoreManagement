import React, { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "../contexts/DataContext";

const formatCurrency = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value || 0);

const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("vi-VN");
};

export default function Reports() {
  const { reports, loading, error } = useData();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const chartRef = useRef(null);
  const chartInstanceRef = useRef(null);

  useEffect(() => {
    if (!reports.revenue.length) return;
    const sorted = [...reports.revenue].sort(
      (a, b) => new Date(a.date) - new Date(b.date),
    );
    setStartDate(sorted[0].date);
    setEndDate(sorted[sorted.length - 1].date);
  }, [reports.revenue]);

  const filteredRevenue = useMemo(() => {
    if (!startDate || !endDate) return reports.revenue;
    const start = new Date(startDate);
    const end = new Date(endDate);
    return reports.revenue.filter((row) => {
      const current = new Date(row.date);
      return current >= start && current <= end;
    });
  }, [endDate, reports.revenue, startDate]);

  const totalRevenue = useMemo(
    () => filteredRevenue.reduce((sum, row) => sum + (row.amount || 0), 0),
    [filteredRevenue],
  );

  useEffect(() => {
    if (!window.Chart || !chartRef.current) return;
    const labels = filteredRevenue.map((row) =>
      new Date(row.date).toLocaleDateString("vi-VN", {
        month: "short",
        year: "2-digit",
      }),
    );
    const data = filteredRevenue.map((row) => row.amount || 0);

    if (!chartInstanceRef.current) {
      chartInstanceRef.current = new window.Chart(chartRef.current, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Doanh thu",
              data,
              borderColor: "#4f46e5",
              backgroundColor: "rgba(79, 70, 229, 0.15)",
              tension: 0.35,
              fill: true,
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
    chartInstanceRef.current.data.datasets[0].data = data;
    chartInstanceRef.current.update();
  }, [filteredRevenue]);

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Báo cáo và phân tích</h2>
          <p className="mt-2 text-slate-500">
            Báo cáo được lấy trực tiếp từ backend Java và MySQL.
          </p>
        </div>
        <button
          onClick={() => setShowFilters((prev) => !prev)}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <i className="fa-solid fa-filter mr-2" /> Lọc dữ liệu
        </button>
      </div>

      {showFilters && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <input
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
            <input
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Tổng doanh thu</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Giá trị tồn kho</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(
              reports.inventory.reduce((sum, item) => sum + (item.value || 0), 0),
            )}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Người dùng</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{reports.users.total}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">Biểu đồ doanh thu</h3>
          <div className="relative h-64">
            <canvas ref={chartRef} />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">Danh sách doanh thu</h3>
          <div className="space-y-3">
            {filteredRevenue.map((item) => (
              <div
                key={`${item.date}-${item.amount}`}
                className="flex items-center justify-between"
              >
                <span className="text-sm text-slate-600">{formatDate(item.date)}</span>
                <span className="text-sm font-semibold text-slate-900">
                  {formatCurrency(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(loading || error) && (
        <div className="mt-6 text-sm text-slate-500">
          {loading ? "Đang tải dữ liệu..." : error}
        </div>
      )}
    </div>
  );
}
