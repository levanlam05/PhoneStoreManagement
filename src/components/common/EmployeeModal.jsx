import React, { useEffect, useState } from "react";

const defaultForm = {
  id: "",
  name: "",
  role: "",
  department: "",
  status: "ACTIVE",
  avatar: "",
  resume: "",
};

export default function EmployeeModal({
  isOpen,
  onClose,
  onSave,
  employeeEdit,
}) {
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    setFormData(employeeEdit ? { ...defaultForm, ...employeeEdit } : defaultForm);
  }, [employeeEdit, isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((previous) => ({ ...previous, avatar: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-8 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-600">
              Hồ sơ nhân sự
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-900">
              {employeeEdit ? "Cập nhật nhân viên" : "Thêm nhân viên mới"}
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
          <div className="grid gap-6 md:grid-cols-[180px_minmax(0,1fr)]">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Ảnh đại diện
              </label>
              <div className="flex flex-col items-center gap-4 rounded-[24px] bg-slate-50 p-5">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-[24px] bg-slate-100">
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt="Ảnh nhân viên"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <i className="fa-solid fa-user text-3xl text-slate-400" />
                  )}
                </div>
                <label className="cursor-pointer rounded-xl bg-white px-4 py-2 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50">
                  Tải ảnh lên
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-5">
              <Field label="Họ và tên *">
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  placeholder="Ví dụ: Nguyễn Văn A"
                />
              </Field>

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Chức vụ *">
                  <input
                    type="text"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                    placeholder="Ví dụ: Nhân viên bán hàng"
                  />
                </Field>
                <Field label="Phòng ban *">
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                    placeholder="Ví dụ: Kinh doanh"
                  />
                </Field>
              </div>

              <Field label="Mô tả hồ sơ">
                <textarea
                  name="resume"
                  value={formData.resume}
                  onChange={handleChange}
                  rows={4}
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  placeholder="Tóm tắt kinh nghiệm, kỹ năng và ghi chú liên quan"
                />
              </Field>

              <Field label="Trạng thái *">
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                >
                  <option value="ACTIVE">Đang làm việc</option>
                  <option value="ON_LEAVE">Đang nghỉ phép</option>
                  <option value="INACTIVE">Ngưng làm việc</option>
                </select>
              </Field>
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
              Lưu nhân viên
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
