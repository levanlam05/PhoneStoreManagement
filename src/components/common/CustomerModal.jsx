import React, { useEffect, useState } from "react";

const defaultForm = {
  id: "",
  username: "",
  password: "",
  name: "",
  phone: "",
  email: "",
  address: "",
  loyaltyPoints: 0,
  status: "ACTIVE",
  roles: ["CUSTOMER"],
};

export default function CustomerModal({ customer, onSave, onClose }) {
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    setFormData(
      customer
        ? { ...defaultForm, ...customer, password: "", roles: ["CUSTOMER"] }
        : defaultForm,
    );
  }, [customer]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({
      ...formData,
      loyaltyPoints: Number(formData.loyaltyPoints || 0),
      roles: ["CUSTOMER"],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-8 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-600">
              Tài khoản khách hàng
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-900">
              {customer ? "Cập nhật khách hàng" : "Thêm khách hàng mới"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 transition hover:text-rose-500"
          >
            <i className="fa-solid fa-xmark text-2xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-8">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Tên đăng nhập *">
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              />
            </Field>
            <Field
              label={
                customer ? "Mật khẩu mới (bỏ trống nếu giữ nguyên)" : "Mật khẩu *"
              }
            >
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required={!customer}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              />
            </Field>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Họ và tên *">
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              />
            </Field>
            <Field label="Số điện thoại *">
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              />
            </Field>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Email *">
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              />
            </Field>
            <Field label="Trạng thái">
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              >
                <option value="ACTIVE">Hoạt động</option>
                <option value="PENDING">Chờ kích hoạt</option>
                <option value="LOCKED">Đã khóa</option>
              </select>
            </Field>
          </div>

          <Field label="Địa chỉ">
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
            />
          </Field>

          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Điểm thưởng">
              <input
                type="number"
                name="loyaltyPoints"
                value={formData.loyaltyPoints}
                onChange={handleChange}
                min="0"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              />
            </Field>
            <div className="rounded-[24px] bg-emerald-50 p-5 text-sm text-emerald-800">
              <div className="font-semibold">Vai trò mặc định</div>
              <p className="mt-2 leading-6">
                Khách hàng luôn được gán vai trò <strong>CUSTOMER</strong> để
                đăng nhập vào khu mua sắm và theo dõi đơn cá nhân.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
            >
              <i className="fa-solid fa-floppy-disk mr-2" />
              Lưu khách hàng
            </button>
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
