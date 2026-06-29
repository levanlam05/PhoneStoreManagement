import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import OrderModal from "../components/common/OrderModal";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { formatCurrency } from "../utils/formatters";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  PERMISSIONS,
  ROLES,
  getStatusLabel,
} from "../utils/security";

export default function OrdersPage() {
  const { orders, updateOrder, deleteOrder, loading } = useData();
  const { hasPermission, hasRole } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const canUpdate =
    hasPermission(PERMISSIONS.ORDER_UPDATE) || hasRole(ROLES.ADMIN);
  const canApprove =
    hasPermission(PERMISSIONS.ORDER_APPROVE) || hasRole(ROLES.ADMIN);
  const canDelete =
    hasPermission(PERMISSIONS.ORDER_DELETE) || hasRole(ROLES.ADMIN);

  const filteredOrders = useMemo(
    () =>
      statusFilter === "ALL"
        ? orders
        : orders.filter((order) => order.status === statusFilter),
    [orders, statusFilter],
  );

  const orderStats = useMemo(() => {
    const pending = orders.filter((item) => item.status === "PENDING").length;
    const shipping = orders.filter((item) => item.status === "SHIPPING").length;
    const completed = orders.filter((item) => item.status === "COMPLETED").length;
    const revenue = orders
      .filter((item) => item.status === "COMPLETED")
      .reduce((total, item) => total + Number(item.totalAmount || 0), 0);

    return { total: orders.length, pending, shipping, completed, revenue };
  }, [orders]);

  const handleStatusChange = async (orderId, newStatus) => {
    if (!canUpdate && !canApprove) {
      return;
    }

    try {
      await updateOrder(orderId, { status: newStatus });
      toast.success("Đã cập nhật trạng thái đơn hàng.");
    } catch (error) {
      toast.error(error.message || "Không thể cập nhật trạng thái đơn hàng.");
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!canDelete) {
      return;
    }

    if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng #${orderId}?`)) {
      return;
    }

    try {
      await deleteOrder(orderId);
      toast.success("Đã xóa đơn hàng.");
    } catch (error) {
      toast.error(error.message || "Không thể xóa đơn hàng.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl animate-fade-in">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-600">
            Bán hàng & giao vận
          </p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            Quản lý đơn hàng
          </h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            Theo dõi toàn bộ đơn hàng phát sinh trong hệ thống, cập nhật trạng
            thái xử lý và kiểm soát doanh thu hoàn thành.
          </p>
        </div>
        <div className="rounded-[24px] bg-slate-900 px-6 py-5 text-white shadow-sm">
          <div className="text-sm text-white/70">Doanh thu hoàn thành</div>
          <div className="mt-2 text-2xl font-bold">
            {formatCurrency(orderStats.revenue)}
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <StatCard label="Tổng đơn" value={orderStats.total} tone="slate" />
        <StatCard label="Chờ xác nhận" value={orderStats.pending} tone="amber" />
        <StatCard label="Đang giao" value={orderStats.shipping} tone="blue" />
        <StatCard label="Hoàn thành" value={orderStats.completed} tone="green" />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <StatusChip
          active={statusFilter === "ALL"}
          onClick={() => setStatusFilter("ALL")}
        >
          Tất cả
        </StatusChip>
        {ORDER_STATUS_OPTIONS.map((status) => (
          <StatusChip
            key={status}
            active={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {getStatusLabel(status, ORDER_STATUS_LABELS)}
          </StatusChip>
        ))}
      </div>

      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px]">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                <th className="px-6 py-5 text-left">Đơn hàng</th>
                <th className="px-6 py-5 text-left">Khách hàng</th>
                <th className="px-6 py-5 text-left">Sản phẩm</th>
                <th className="px-6 py-5 text-left">Tổng tiền</th>
                <th className="px-6 py-5 text-left">Trạng thái</th>
                <th className="px-6 py-5 text-left">Ngày đặt</th>
                <th className="px-6 py-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Đang tải dữ liệu đơn hàng...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Không có đơn hàng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-5">
                      <div className="font-mono font-semibold text-slate-900">
                        #{order.id}
                      </div>
                      <div className="text-xs text-slate-500">
                        Mã người dùng: {order.userId || "Khách vãng lai"}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-semibold text-slate-900">
                        {order.customerName}
                      </div>
                      <div className="text-slate-500">{order.customerPhone}</div>
                    </td>
                    <td className="px-6 py-5 text-slate-700">
                      <div className="space-y-1">
                        {order.items?.map((item) => (
                          <div key={`${order.id}-${item.productId}`}>
                            {item.productName} x{item.quantity}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-5 font-semibold text-emerald-700">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-6 py-5">
                      {canUpdate || canApprove ? (
                        <select
                          value={order.status}
                          onChange={(event) =>
                            handleStatusChange(order.id, event.target.value)
                          }
                          className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                        >
                          {ORDER_STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {getStatusLabel(status, ORDER_STATUS_LABELS)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                          {getStatusLabel(order.status, ORDER_STATUS_LABELS)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-5 text-slate-500">
                      {order.orderDate
                        ? new Date(order.orderDate).toLocaleDateString("vi-VN")
                        : ""}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(order);
                            setIsModalOpen(true);
                          }}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          Chi tiết
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && selectedOrder && (
        <OrderModal
          order={selectedOrder}
          canEdit={canUpdate || canApprove}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedOrder(null);
          }}
          onUpdate={async (updatedOrder) => {
            if (!canUpdate && !canApprove) {
              toast.error("Bạn không có quyền cập nhật đơn hàng.");
              return;
            }

            try {
              await updateOrder(selectedOrder.id, updatedOrder);
              toast.success("Đã cập nhật đơn hàng.");
              setIsModalOpen(false);
              setSelectedOrder(null);
            } catch (error) {
              toast.error(error.message || "Không thể cập nhật đơn hàng.");
            }
          }}
        />
      )}
    </div>
  );
}

function StatusChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100"
          : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

function StatCard({ label, value, tone }) {
  const tones = {
    slate: "bg-slate-900 text-white",
    amber: "bg-amber-500 text-white",
    blue: "bg-sky-500 text-white",
    green: "bg-emerald-600 text-white",
  };

  return (
    <div className={`rounded-[24px] p-5 shadow-sm ${tones[tone] || tones.slate}`}>
      <div className="text-sm font-medium opacity-90">{label}</div>
      <div className="mt-3 text-3xl font-bold">{value}</div>
    </div>
  );
}
