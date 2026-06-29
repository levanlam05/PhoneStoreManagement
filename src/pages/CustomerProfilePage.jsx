import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { customerApi } from "../services/api";

export default function CustomerProfilePage() {
  const [profile, setProfile] = useState({ name: "", phone: "", address: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "" });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await customerApi.getProfile();
        if (active) {
          setProfile({
            name: data.name || "",
            phone: data.phone || "",
            address: data.address || "",
            email: data.email || "",
          });
        }
      } catch (error) {
        if (active) {
          toast.error(error.message || "Không thể tải hồ sơ.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const data = await customerApi.updateProfile({
        name: profile.name,
        phone: profile.phone,
        address: profile.address,
      });
      setProfile((previous) => ({ ...previous, ...data }));
      toast.success("Đã cập nhật hồ sơ.");
    } catch (error) {
      toast.error(error.message || "Không thể cập nhật hồ sơ.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setSavingPassword(true);
    try {
      await customerApi.changePassword(passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      toast.success("Đã đổi mật khẩu thành công.");
    } catch (error) {
      toast.error(error.message || "Không thể đổi mật khẩu.");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="text-slate-500">Đang tải hồ sơ...</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900">Thông tin cá nhân</h1>
          <p className="mt-2 text-slate-500">Cập nhật thông tin liên hệ của tài khoản khách hàng.</p>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Họ và tên</label>
            <input
              value={profile.name}
              onChange={(event) => setProfile((previous) => ({ ...previous, name: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-indigo-500 focus:bg-white"
              required
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
            <input
              value={profile.email}
              disabled
              className="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Số điện thoại</label>
            <input
              value={profile.phone}
              onChange={(event) => setProfile((previous) => ({ ...previous, phone: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Địa chỉ</label>
            <textarea
              rows={4}
              value={profile.address}
              onChange={(event) => setProfile((previous) => ({ ...previous, address: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-2xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {savingProfile ? "Đang lưu..." : "Lưu hồ sơ"}
          </button>
        </form>
      </section>

      <section className="rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
        <div className="mb-6">
          <h2 className="text-3xl font-bold">Đổi mật khẩu</h2>
          <p className="mt-2 text-slate-400">
            Nhập mật khẩu hiện tại trước khi đặt mật khẩu mới.
          </p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">Mật khẩu hiện tại</label>
            <input
              type="password"
              value={passwordForm.currentPassword}
              onChange={(event) =>
                setPasswordForm((previous) => ({
                  ...previous,
                  currentPassword: event.target.value,
                }))
              }
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none focus:border-indigo-400"
              required
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">Mật khẩu mới</label>
            <input
              type="password"
              value={passwordForm.newPassword}
              onChange={(event) =>
                setPasswordForm((previous) => ({
                  ...previous,
                  newPassword: event.target.value,
                }))
              }
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none focus:border-indigo-400"
              required
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="rounded-2xl bg-white px-5 py-3 font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-60"
          >
            {savingPassword ? "Đang cập nhật..." : "Đổi mật khẩu"}
          </button>
        </form>
      </section>
    </div>
  );
}
