import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import UserModal from "../components/common/UserModal";
import { useData } from "../contexts/DataContext";
import {
  getRoleLabel,
  getStatusLabel,
  USER_STATUS_LABELS,
} from "../utils/security";

function summarizePermissions(permissions = []) {
  if (permissions.length === 0) {
    return "Chưa có quyền thao tác";
  }
  if (permissions.length <= 3) {
    return permissions.join(", ");
  }
  return `${permissions.slice(0, 3).join(", ")} và ${permissions.length - 3} quyền khác`;
}

export default function UsersPage() {
  const { users, addUser, updateUser, deleteUser, loading } = useData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const staffCount = useMemo(
    () => users.filter((user) => !(user.roles || []).includes("CUSTOMER")).length,
    [users],
  );

  const handleSave = async (userData) => {
    try {
      if (userData.id) {
        await updateUser(userData.id, userData);
        toast.success("Đã cập nhật tài khoản.");
      } else {
        await addUser(userData);
        toast.success("Đã tạo tài khoản mới.");
      }
      setIsModalOpen(false);
      setEditingUser(null);
    } catch (error) {
      toast.error(error.message || "Không thể lưu tài khoản.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản ${id}?`)) {
      return;
    }

    try {
      await deleteUser(id);
      toast.success("Đã xóa tài khoản.");
    } catch (error) {
      toast.error(error.message || "Không thể xóa tài khoản.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl animate-fade-in">
      <div className="mb-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[1.75rem] bg-gradient-to-br from-emerald-500 to-emerald-700 p-8 text-white shadow-[0_24px_60px_rgba(16,185,129,0.28)]">
          <div className="text-xs uppercase tracking-[0.35em] text-emerald-100">
            Phân quyền hệ thống
          </div>
          <h2 className="mt-3 text-3xl font-black">Quản lý tài khoản và vai trò</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50">
            Theo dõi trạng thái người dùng, gán vai trò theo mô hình 5 nhóm quyền
            cốt lõi và đảm bảo mỗi tài khoản có đúng permission phục vụ nghiệp vụ.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm text-slate-500">Tổng tài khoản</div>
            <div className="mt-2 text-3xl font-bold text-slate-900">
              {users.length}
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm text-slate-500">Nhân sự nội bộ</div>
            <div className="mt-2 text-3xl font-bold text-slate-900">
              {staffCount}
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Danh sách tài khoản</h3>
          <p className="mt-1 text-sm text-slate-500">
            Tạo, cập nhật và gán vai trò cho admin, quản lý, bán hàng, kho và khách
            hàng.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingUser(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition-all hover:bg-emerald-700"
        >
          <i className="fa-solid fa-plus" /> Tạo tài khoản
        </button>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-widest text-slate-500">
              <th className="p-5">Mã</th>
              <th className="p-5">Tài khoản</th>
              <th className="p-5">Vai trò</th>
              <th className="p-5">Quyền nổi bật</th>
              <th className="p-5">Trạng thái</th>
              <th className="p-5 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {loading ? (
              <tr>
                <td colSpan="6" className="p-10 text-center text-slate-500">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-10 text-center text-slate-500">
                  Chưa có tài khoản nào.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="group transition-colors hover:bg-slate-50/80">
                  <td className="p-5 font-bold text-slate-700">{user.id}</td>
                  <td className="p-5">
                    <div className="font-semibold text-slate-900">{user.name}</div>
                    <div className="text-xs text-slate-500">{user.username}</div>
                    <div className="mt-1 text-xs text-slate-400">{user.email}</div>
                  </td>
                  <td className="p-5">
                    <div className="flex flex-wrap gap-2">
                      {(user.roles || []).map((role) => (
                        <span
                          key={`${user.id}-${role}`}
                          className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                        >
                          {getRoleLabel(role)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-5 text-slate-600">
                    {summarizePermissions(user.permissions)}
                  </td>
                  <td className="p-5">
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                      {getStatusLabel(user.status, USER_STATUS_LABELS)}
                    </span>
                  </td>
                  <td className="p-5 text-center">
                    <div className="flex items-center justify-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        onClick={() => {
                          setEditingUser(user);
                          setIsModalOpen(true);
                        }}
                        className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600 transition-colors hover:bg-emerald-600 hover:text-white"
                      >
                        <i className="fa-solid fa-pen text-sm" />
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="grid h-9 w-9 place-items-center rounded-lg bg-red-50 text-red-600 transition-colors hover:bg-red-600 hover:text-white"
                      >
                        <i className="fa-solid fa-trash text-sm" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <UserModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingUser(null);
        }}
        onSave={handleSave}
        userEdit={editingUser}
      />
    </div>
  );
}
