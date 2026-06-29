import React, { useEffect, useState } from "react";
import { formatCurrency } from "../../utils/formatters";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  getStatusLabel,
} from "../../utils/security";

const defaultForm = {
  status: "PENDING",
  deliveryDate: "",
  notes: "",
};

export default function OrderModal({ order, canEdit = true, onClose, onUpdate }) {
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    if (!order) {
      return;
    }

    setFormData({
      status: order.status || "PENDING",
      deliveryDate: order.deliveryDate || "",
      notes: order.notes || "",
    });
  }, [order]);

  if (!order) {
    return null;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onUpdate(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-5 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
              Điều phối đơn hàng
            </p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              Chi tiết đơn hàng #{order.id}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Xem nhanh khách hàng, sản phẩm và cập nhật trạng thái xử lý.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-rose-500"
          >
            <i className="fa-solid fa-xmark text-2xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Khách hàng">
                  <input
                    value={order.customerName}
                    readOnly
                    className={readOnlyClass()}
                  />
                </Field>
                <Field label="Số điện thoại">
                  <input
                    value={order.customerPhone}
                    readOnly
                    className={readOnlyClass()}
                  />
                </Field>
              </div>

              <div>
                <label className="mb-3 block text-sm font-semibold text-slate-700">
                  Danh sách sản phẩm
                </label>
                <div className="max-h-[260px] space-y-3 overflow-y-auto rounded-[20px] border border-slate-200 bg-slate-50 p-3">
                  {order.items?.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}`}
                      className="flex items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">
                          {item.productName}
                        </div>
                        <div className="text-sm text-slate-500">
                          Số lượng: {item.quantity}
                        </div>
                      </div>
                      <div className="shrink-0 font-semibold text-slate-900">
                        {formatCurrency(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-[20px] border border-slate-200 bg-white px-4 py-4">
                  <span className="text-base font-semibold text-slate-900">
                    Tổng cộng
                  </span>
                  <span className="text-2xl font-bold text-emerald-700">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Trạng thái">
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={editableClass()}
                  >
                    {ORDER_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {getStatusLabel(status, ORDER_STATUS_LABELS)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Ngày giao dự kiến">
                  <input
                    type="date"
                    name="deliveryDate"
                    value={formData.deliveryDate}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={editableClass()}
                  />
                </Field>
              </div>

              <Field label="Ghi chú xử lý">
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={4}
                  disabled={!canEdit}
                  className={`${editableClass()} resize-none`}
                  placeholder="Nhập ghi chú giao vận hoặc xử lý nội bộ"
                />
              </Field>

              <div className="grid gap-4 rounded-[22px] bg-slate-50 p-4 text-sm text-slate-600 md:grid-cols-3">
                <InfoItem
                  label="Ngày đặt"
                  value={
                    order.orderDate
                      ? new Date(order.orderDate).toLocaleDateString("vi-VN")
                      : "Chưa có"
                  }
                />
                <InfoItem
                  label="Trạng thái hiện tại"
                  value={getStatusLabel(formData.status, ORDER_STATUS_LABELS)}
                />
                <InfoItem
                  label="Người mua"
                  value={order.customerName || "Khách vãng lai"}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Đóng
            </button>
            {canEdit && (
              <button
                type="submit"
                className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
              >
                <i className="fa-solid fa-floppy-disk mr-2" />
                Cập nhật đơn hàng
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
        {label}
      </div>
      <div className="mt-2 font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function readOnlyClass() {
  return "w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-slate-600";
}

function editableClass() {
  return "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-100";
}
