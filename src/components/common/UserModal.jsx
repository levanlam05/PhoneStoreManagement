import React, { useEffect, useMemo, useState } from "react";
import {
  ROLE_LABELS,
  ROLES,
  getRoleDescription,
  getRoleLabel,
} from "../../utils/security";

const defaultForm = {
  id: "",
  username: "",
  password: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  status: "ACTIVE",
  loyaltyPoints: 0,
  roles: [ROLES.CUSTOMER],
};

const roleOptions = Object.keys(ROLE_LABELS);

function toggleRole(role, selectedRoles) {
  if (selectedRoles.includes(role)) {
    return selectedRoles.filter((value) => value !== role);
  }

  return [...selectedRoles, role];
}

export default function UserModal({ isOpen, onClose, onSave, userEdit }) {
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    if (userEdit) {
      setFormData({
        ...defaultForm,
        ...userEdit,
        password: "",
        roles: userEdit.roles?.length ? userEdit.roles : [ROLES.CUSTOMER],
      });
      return;
    }

    setFormData(defaultForm);
  }, [isOpen, userEdit]);

  const selectedRoleLabels = useMemo(
    () => formData.roles.map((role) => getRoleLabel(role)).join(", "),
    [formData.roles],
  );

  if (!isOpen) {
    return null;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({
      ...formData,
      loyaltyPoints: Number(formData.loyaltyPoints || 0),
      roles: formData.roles.length ? formData.roles : [ROLES.CUSTOMER],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 px-4 py-6 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.28)]">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-5 md:px-8">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              {userEdit ? "Cập nhật tài khoản" : "Tạo tài khoản mới"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Chọn đúng vai trò để hệ thống tự cấp quyền thao tác tương ứng.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 transition hover:text-red-500"
          >
            <i className="fa-solid fa-xmark text-2xl" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
              <div className="space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Tên đăng nhập *">
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    label={
                      userEdit ? "Mật khẩu (để trống nếu giữ nguyên)" : "Mật khẩu *"
                    }
                  >
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required={!userEdit}
                      className={inputClass}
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
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Email *">
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Số điện thoại">
                    <input
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Trạng thái">
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className={inputClass}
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
                    className={inputClass}
                  />
                </Field>

                <Field label="Điểm thưởng">
                  <input
                    type="number"
                    min="0"
                    name="loyaltyPoints"
                    value={formData.loyaltyPoints}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 lg:max-h-[calc(92vh-15rem)] lg:overflow-y-auto">
                <div className="mb-3">
                  <div className="text-sm font-semibold text-slate-700">Vai trò</div>
                  <div className="mt-1 text-xs text-slate-500">
                    Có thể gán nhiều vai trò trên cùng một tài khoản.
                  </div>
                </div>

                <div className="space-y-3">
                  {roleOptions.map((role) => (
                    <label
                      key={role}
                      className="block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-300"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={formData.roles.includes(role)}
                          onChange={() =>
                            setFormData((previous) => ({
                              ...previous,
                              roles: toggleRole(role, previous.roles),
                            }))
                          }
                          className="mt-1"
                        />
                        <div>
                          <div className="font-semibold text-slate-800">
                            {getRoleLabel(role)}
                          </div>
                          <div className="mt-1 text-sm leading-6 text-slate-500">
                            {getRoleDescription(role)}
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-slate-200">
                  <div className="font-semibold text-white">Vai trò đã chọn</div>
                  <div className="mt-1">
                    {selectedRoleLabels ||
                      "Chưa chọn vai trò, hệ thống sẽ mặc định là Khách hàng."}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-white px-6 py-5 md:px-8">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-200 transition hover:bg-emerald-700 active:scale-95"
            >
              <i className="fa-solid fa-floppy-disk mr-2" />
              Lưu tài khoản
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
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none transition-all focus:bg-white focus:ring-2 focus:ring-emerald-500";
