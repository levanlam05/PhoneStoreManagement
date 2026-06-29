import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { customerApi } from "../services/api";
import { formatCurrency } from "../utils/formatters";
import { BANK_TRANSFER_PAYMENT, buildVietQrUrl } from "../utils/payment";
import {
  getStatusLabel,
  ORDER_STATUS_LABELS,
  PERMISSIONS,
} from "../utils/security";
import { useAuth } from "../contexts/AuthContext";

export default function CustomerOrdersPage() {
  const { hasPermission, hasRole } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelingId, setCancelingId] = useState(null);

  const canCancelOwnOrder =
    hasRole("ADMIN") || hasPermission(PERMISSIONS.MY_ORDER_CANCEL);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const data = await customerApi.listOrders();
        if (active) {
          setOrders(data || []);
        }
      } catch (error) {
        if (active) {
          toast.error(error.message || "Không thể tải đơn hàng của bạn.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadOrders();

    return () => {
      active = false;
    };
  }, []);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm(`Bạn có chắc muốn hủy đơn hàng #${orderId}?`)) {
      return;
    }

    try {
      setCancelingId(orderId);
      const updatedOrder = await customerApi.cancelOrder(orderId);
      setOrders((previous) =>
        previous.map((order) => (order.id === orderId ? updatedOrder : order)),
      );
      toast.success("Đã hủy đơn hàng thành công.");
    } catch (error) {
      toast.error(error.message || "Không thể hủy đơn hàng.");
    } finally {
      setCancelingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Đơn hàng của tôi</h1>
        <p className="mt-2 text-slate-500">
          Backend tự lấy danh tính từ JWT và chỉ trả về các đơn hàng thuộc tài
          khoản hiện tại.
        </p>
      </div>

      {loading ? (
        <div className="text-slate-500">Đang tải đơn hàng...</div>
      ) : orders.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          Bạn chưa có đơn hàng nào.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canCancelThisOrder =
              canCancelOwnOrder && order.status === "PENDING";

            return (
              <article
                key={order.id}
                className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="text-sm text-slate-400">Đơn hàng #{order.id}</div>
                    <div className="mt-1 text-xl font-bold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-fit rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                      {getStatusLabel(order.status, ORDER_STATUS_LABELS)}
                    </span>
                    {canCancelThisOrder && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order.id)}
                        disabled={cancelingId === order.id}
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {cancelingId === order.id ? "Đang hủy..." : "Hủy đơn"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-3">
                  {order.items?.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}`}
                      className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {item.productName}
                        </div>
                        <div className="text-sm text-slate-500">
                          Số lượng: {item.quantity}
                        </div>
                      </div>
                      <div className="font-semibold text-slate-900">
                        {formatCurrency(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>

                {order.status === "PENDING" && (
                  <div className="mt-5 grid gap-4 rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 md:grid-cols-[160px_minmax(0,1fr)]">
                    <img
                      src={buildVietQrUrl(
                        order.totalAmount,
                        `Thanh toan don hang ${order.id}`,
                      )}
                      alt={`Mã QR chuyển khoản đơn hàng #${order.id}`}
                      className="h-40 w-40 rounded-2xl border border-white bg-white object-contain"
                    />
                    <div className="space-y-3">
                      <div>
                        <div className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
                          Thanh toán chuyển khoản
                        </div>
                        <div className="mt-1 text-sm text-slate-600">
                          Quét mã VietQR hoặc chuyển khoản theo thông tin bên dưới.
                        </div>
                      </div>
                      <div className="grid gap-2 text-sm sm:grid-cols-2">
                        <PaymentInfo label="Ngân hàng" value={BANK_TRANSFER_PAYMENT.bankName} />
                        <PaymentInfo
                          label="Chủ tài khoản"
                          value={BANK_TRANSFER_PAYMENT.accountName}
                        />
                        <PaymentInfo
                          label="Số tài khoản"
                          value={BANK_TRANSFER_PAYMENT.accountNumber}
                        />
                        <PaymentInfo
                          label="Số tiền"
                          value={formatCurrency(order.totalAmount)}
                          strong
                        />
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PaymentInfo({ label, value, strong = false }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3">
      <div className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
        {label}
      </div>
      <div className={`mt-1 font-semibold ${strong ? "text-emerald-700" : "text-slate-900"}`}>
        {value}
      </div>
    </div>
  );
}
