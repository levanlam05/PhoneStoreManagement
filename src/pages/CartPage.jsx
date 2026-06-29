import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { customerApi } from "../services/api";
import { useCart } from "../contexts/CartContext";
import { formatCurrency } from "../utils/formatters";
import { BANK_TRANSFER_PAYMENT, buildVietQrUrl } from "../utils/payment";

export default function CartPage() {
  const navigate = useNavigate();
  const { items, totalAmount, updateQuantity, removeFromCart, clearCart } =
    useCart();
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const vietQrUrl = buildVietQrUrl(totalAmount, "Thanh toan don hang");

  const handleCheckout = async () => {
    if (!items.length) {
      return;
    }

    setSubmitting(true);
    try {
      await customerApi.createOrder({
        notes,
        items: items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          price: item.price,
        })),
      });
      clearCart();
      setNotes("");
      toast.success("Đã tạo đơn hàng thành công.");
      navigate("/my-orders");
    } catch (error) {
      toast.error(error.message || "Không thể tạo đơn hàng.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Giỏ hàng của bạn</h1>
            <p className="mt-2 text-slate-500">
              Kiểm tra lại sản phẩm, số lượng và tổng tiền trước khi tạo đơn.
            </p>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="rounded-xl border border-slate-200 px-4 py-2 text-slate-600 hover:bg-slate-50"
          >
            Xóa toàn bộ
          </button>
        </div>

        {!items.length ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-slate-500">
            Giỏ hàng của bạn đang trống.
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <article
                key={item.productId}
                className="flex flex-col gap-4 rounded-3xl border border-slate-200 p-5 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="h-24 w-20 overflow-hidden rounded-2xl bg-slate-100">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-400">
                        <i className="fa-solid fa-image" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {item.productName}
                    </h2>
                    <div className="mt-1 text-sm text-slate-500">
                      {formatCurrency(item.price)} / sản phẩm
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max={item.stock || 999}
                    value={item.quantity}
                    onChange={(event) =>
                      updateQuantity(item.productId, event.target.value)
                    }
                    className="w-24 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  <div className="w-36 text-right font-semibold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    className="grid h-11 w-11 place-items-center rounded-2xl bg-red-50 text-red-600 hover:bg-red-100"
                  >
                    <i className="fa-solid fa-trash" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <aside className="h-fit rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
        <div className="text-xs uppercase tracking-[0.35em] text-indigo-300">
          Thanh toán
        </div>
        <h2 className="mt-3 text-2xl font-bold">Tạo đơn hàng</h2>
        <div className="mt-6 flex items-center justify-between text-slate-300">
          <span>Tổng tiền</span>
          <span className="text-3xl font-black text-white">
            {formatCurrency(totalAmount)}
          </span>
        </div>

        <div className="mt-6 rounded-3xl border border-white/10 bg-white p-4 text-slate-900">
          <div className="flex items-start gap-4">
            <img
              src={vietQrUrl}
              alt="Mã QR chuyển khoản Techcombank"
              className="h-32 w-32 rounded-2xl border border-slate-200 object-contain"
            />
            <div className="min-w-0 flex-1 space-y-2 text-sm">
              <div className="font-bold text-slate-900">Chuyển khoản</div>
              <PaymentRow label="Ngân hàng" value={BANK_TRANSFER_PAYMENT.bankName} />
              <PaymentRow
                label="Chủ tài khoản"
                value={BANK_TRANSFER_PAYMENT.accountName}
              />
              <PaymentRow
                label="Số tài khoản"
                value={BANK_TRANSFER_PAYMENT.accountNumber}
              />
              <PaymentRow label="Số tiền" value={formatCurrency(totalAmount)} strong />
            </div>
          </div>
        </div>

        <label className="mb-2 mt-6 block text-sm font-semibold text-slate-200">
          Ghi chú
        </label>
        <textarea
          rows={4}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-indigo-400"
          placeholder="Nhập ghi chú giao hàng hoặc thông tin liên hệ"
        />

        <button
          type="button"
          onClick={handleCheckout}
          disabled={!items.length || submitting}
          className="mt-6 w-full rounded-2xl bg-indigo-500 px-4 py-3 font-semibold text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
        >
          {submitting ? "Đang gửi đơn..." : "Xác nhận đặt hàng"}
        </button>
      </aside>
    </div>
  );
}

function PaymentRow({ label, value, strong = false }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span
        className={`text-right ${strong ? "font-bold text-indigo-600" : "font-semibold text-slate-900"}`}
      >
        {value}
      </span>
    </div>
  );
}
