import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import EmployeeHistoryModal from "../components/common/EmployeeHistoryModal";
import EmployeeModal from "../components/common/EmployeeModal";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import {
  EMPLOYEE_STATUS_LABELS,
  PERMISSIONS,
  ROLES,
  getStatusLabel,
} from "../utils/security";

export default function EmployeePage() {
  const { employees, addEmployee, updateEmployee, deleteEmployee, loading } =
    useData();
  const { hasPermission, hasRole } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [historyEmployee, setHistoryEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortKey, setSortKey] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");

  const canCreate =
    hasPermission(PERMISSIONS.STAFF_CREATE) || hasRole(ROLES.ADMIN);
  const canUpdate =
    hasPermission(PERMISSIONS.STAFF_UPDATE) || hasRole(ROLES.ADMIN);
  const canDelete =
    hasPermission(PERMISSIONS.STAFF_DELETE) || hasRole(ROLES.ADMIN);
  const canSchedule =
    hasPermission(PERMISSIONS.STAFF_SCHEDULE) || hasRole(ROLES.ADMIN);

  const filteredEmployees = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return [...employees]
      .filter((employee) => {
        if (!keyword) {
          return true;
        }

        return [employee.id, employee.name, employee.role, employee.department]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      })
      .sort((first, second) => {
        const firstValue = (first[sortKey] || "").toString().toLowerCase();
        const secondValue = (second[sortKey] || "").toString().toLowerCase();

        if (firstValue < secondValue) {
          return sortOrder === "asc" ? -1 : 1;
        }
        if (firstValue > secondValue) {
          return sortOrder === "asc" ? 1 : -1;
        }
        return 0;
      });
  }, [employees, searchTerm, sortKey, sortOrder]);

  const employeeStats = useMemo(() => {
    const active = employees.filter((item) => item.status === "ACTIVE").length;
    const onLeave = employees.filter((item) => item.status === "ON_LEAVE").length;
    const inactive = employees.filter((item) => item.status === "INACTIVE").length;

    return { total: employees.length, active, onLeave, inactive };
  }, [employees]);

  const handleSave = async (employeeData) => {
    const isEditing = Boolean(employeeData.id);
    const allowed = isEditing ? canUpdate : canCreate;

    if (!allowed) {
      toast.error("Bạn không có quyền lưu hồ sơ nhân viên.");
      return;
    }

    try {
      if (isEditing) {
        await updateEmployee(employeeData.id, employeeData);
        toast.success("Đã cập nhật thông tin nhân viên.");
      } else {
        await addEmployee(employeeData);
        toast.success("Đã thêm nhân viên mới.");
      }

      setIsModalOpen(false);
      setEditingEmployee(null);
    } catch (error) {
      toast.error(error.message || "Không thể lưu nhân viên.");
    }
  };

  const handleDelete = async (id) => {
    if (!canDelete) {
      return;
    }

    if (!window.confirm(`Bạn có chắc muốn xóa nhân viên ${id}?`)) {
      return;
    }

    try {
      await deleteEmployee(id);
      toast.success("Đã xóa nhân viên.");
    } catch (error) {
      toast.error(error.message || "Không thể xóa nhân viên.");
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Mã nhân viên",
      "Họ và tên",
      "Chức vụ",
      "Phòng ban",
      "Trạng thái",
      "Hồ sơ",
    ];

    const rows = filteredEmployees.map((employee) => [
      employee.id,
      employee.name,
      employee.role,
      employee.department,
      getStatusLabel(employee.status, EMPLOYEE_STATUS_LABELS),
      employee.resume?.replace(/\r?\n/g, " ") ?? "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "nhan_su_cua_hang.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl animate-fade-in">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-600">
            Nhân sự & vận hành
          </p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            Quản lý nhân viên
          </h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            Theo dõi hồ sơ nhân sự, bộ phận làm việc và trạng thái hiện tại của
            từng nhân viên trong cửa hàng.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <i className="fa-solid fa-file-csv mr-2" />
            Xuất danh sách
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => {
                setEditingEmployee(null);
                setIsModalOpen(true);
              }}
              className="rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
            >
              <i className="fa-solid fa-user-plus mr-2" />
              Thêm nhân viên
            </button>
          )}
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <StatCard label="Tổng nhân sự" value={employeeStats.total} tone="slate" />
        <StatCard label="Đang làm việc" value={employeeStats.active} tone="green" />
        <StatCard label="Đang nghỉ phép" value={employeeStats.onLeave} tone="amber" />
        <StatCard label="Ngưng làm việc" value={employeeStats.inactive} tone="rose" />
      </div>

      <div className="mb-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
        <div className="relative">
          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Tìm theo mã nhân viên, họ tên, chức vụ hoặc phòng ban..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
          />
        </div>
        <select
          value={sortKey}
          onChange={(event) => setSortKey(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
        >
          <option value="name">Sắp xếp theo tên</option>
          <option value="role">Sắp xếp theo chức vụ</option>
          <option value="department">Sắp xếp theo phòng ban</option>
          <option value="status">Sắp xếp theo trạng thái</option>
        </select>
        <select
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
        >
          <option value="asc">Thứ tự tăng dần</option>
          <option value="desc">Thứ tự giảm dần</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                <th className="px-6 py-5">Nhân sự</th>
                <th className="px-6 py-5">Mã</th>
                <th className="px-6 py-5">Chức vụ</th>
                <th className="px-6 py-5">Phòng ban</th>
                <th className="px-6 py-5">Trạng thái</th>
                <th className="px-6 py-5">Hồ sơ</th>
                <th className="px-6 py-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Đang tải dữ liệu nhân sự...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Không tìm thấy nhân viên phù hợp.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="align-top hover:bg-slate-50/80">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
                          {employee.avatar ? (
                            <img
                              src={employee.avatar}
                              alt={employee.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <i className="fa-solid fa-user text-slate-400" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">
                            {employee.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {employee.resumeHistory?.length || 0} lần cập nhật hồ sơ
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-mono font-semibold text-slate-700">
                      {employee.id}
                    </td>
                    <td className="px-6 py-5 text-slate-700">{employee.role}</td>
                    <td className="px-6 py-5 text-slate-700">{employee.department}</td>
                    <td className="px-6 py-5">
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                        {getStatusLabel(employee.status, EMPLOYEE_STATUS_LABELS)}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <p className="max-w-[280px] text-slate-600 line-clamp-3">
                        {employee.resume || "Chưa cập nhật mô tả hồ sơ."}
                      </p>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setHistoryEmployee(employee)}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          Lịch sử
                        </button>
                        {(canUpdate || canSchedule) && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEmployee(employee);
                              setIsModalOpen(true);
                            }}
                            className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                          >
                            Sửa
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(employee.id)}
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

      <EmployeeModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEmployee(null);
        }}
        onSave={handleSave}
        employeeEdit={editingEmployee}
      />

      <EmployeeHistoryModal
        isOpen={Boolean(historyEmployee)}
        onClose={() => setHistoryEmployee(null)}
        employee={historyEmployee}
      />
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const tones = {
    slate: "bg-slate-900 text-white",
    green: "bg-emerald-600 text-white",
    amber: "bg-amber-500 text-white",
    rose: "bg-rose-500 text-white",
  };

  return (
    <div className={`rounded-[24px] p-5 shadow-sm ${tones[tone] || tones.slate}`}>
      <div className="text-sm font-medium opacity-90">{label}</div>
      <div className="mt-3 text-3xl font-bold">{value}</div>
    </div>
  );
}
