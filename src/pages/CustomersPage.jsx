import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import CustomerModal from "../components/common/CustomerModal";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { formatCurrency } from "../utils/formatters";
import {
  PERMISSIONS,
  ROLES,
  USER_STATUS_LABELS,
  getStatusLabel,
} from "../utils/security";

export default function CustomersPage() {
  const { customers, addCustomer, updateCustomer, deleteCustomer, orders, loading } =
    useData();
  const { hasPermission, hasRole } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const canCreate =
    hasPermission(PERMISSIONS.CUSTOMER_CREATE) || hasRole(ROLES.ADMIN);
  const canUpdate =
    hasPermission(PERMISSIONS.CUSTOMER_UPDATE) || hasRole(ROLES.ADMIN);
  const canDelete =
    hasPermission(PERMISSIONS.CUSTOMER_DELETE) || hasRole(ROLES.ADMIN);

  const filteredCustomers = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return customers.filter((customer) => {
      if (!keyword) {
        return true;
      }

      return [customer.name, customer.phone, customer.email, customer.username]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [customers, searchTerm]);

  const customerStats = useMemo(() => {
    const active = customers.filter((item) => item.status === "ACTIVE").length;
    const pending = customers.filter((item) => item.status === "PENDING").length;
    const locked = customers.filter((item) => item.status === "LOCKED").length;

    return { total: customers.length, active, pending, locked };
  }, [customers]);

  const getCustomerOrderCount = (customerId) =>
    orders.filter((order) => String(order.userId) === String(customerId)).length;

  const getCustomerTotalSpent = (customerId) =>
    orders
      .filter(
        (order) =>
          String(order.userId) === String(customerId) &&
          order.status === "COMPLETED",
      )
      .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

  const handleSave = async (customerData) => {
    const isEditing = Boolean(editingCustomer);
    const allowed = isEditing ? canUpdate : canCreate;

    if (!allowed) {
      toast.error("Bạn không có quyền lưu khách hàng.");
      return;
    }

    try {
      if (isEditing) {
        await updateCustomer(editingCustomer.id, customerData);
        toast.success("Đã cập nhật khách hàng.");
      } else {
        await addCustomer(customerData);
        toast.success("Đã thêm khách hàng mới.");
      }

      setIsModalOpen(false);
      setEditingCustomer(null);
    } catch (error) {
      toast.error(error.message || "Không thể lưu khách hàng.");
    }
  };

  const handleDelete = async (id) => {
    if (!canDelete) {
      return;
    }

    const customer = customers.find((item) => item.id === id);
    if (!window.confirm(`Bạn có chắc muốn xóa khách hàng ${customer?.name}?`)) {
      return;
    }

    try {
      await deleteCustomer(id);
      toast.success("Đã xóa khách hàng.");
    } catch (error) {
      toast.error(error.message || "Không thể xóa khách hàng.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl animate-fade-in">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-600">
            CRM cửa hàng
          </p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            Quản lý khách hàng
          </h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            Theo dõi dữ liệu liên hệ, trạng thái tài khoản, số đơn và tổng chi
            tiêu của từng khách hàng trong hệ thống.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setEditingCustomer(null);
              setIsModalOpen(true);
            }}
            className="rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
          >
            <i className="fa-solid fa-user-plus mr-2" />
            Thêm khách hàng
          </button>
        )}
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <StatCard label="Tổng khách hàng" value={customerStats.total} tone="slate" />
        <StatCard label="Đang hoạt động" value={customerStats.active} tone="green" />
        <StatCard label="Chờ kích hoạt" value={customerStats.pending} tone="amber" />
        <StatCard label="Đã khóa" value={customerStats.locked} tone="rose" />
      </div>

      <div className="mb-6">
        <div className="relative max-w-xl">
          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên, số điện thoại, email hoặc tên đăng nhập..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                <th className="px-6 py-5 text-left">Khách hàng</th>
                <th className="px-6 py-5 text-left">Liên hệ</th>
                <th className="px-6 py-5 text-left">Trạng thái</th>
                <th className="px-6 py-5 text-left">Điểm thưởng</th>
                <th className="px-6 py-5 text-left">Đơn hàng</th>
                <th className="px-6 py-5 text-left">Đã chi tiêu</th>
                <th className="px-6 py-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Đang tải dữ liệu khách hàng...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Không có khách hàng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600 text-sm font-bold text-white">
                          {customer.name?.charAt(0)?.toUpperCase() || "K"}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">
                            {customer.name}
                          </div>
                          <div className="text-sm text-slate-500">
                            {customer.address || "Chưa cập nhật địa chỉ"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="text-slate-900">{customer.phone}</div>
                      <div className="text-slate-500">{customer.email}</div>
                      <div className="text-xs text-slate-400">@{customer.username}</div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                        {getStatusLabel(customer.status, USER_STATUS_LABELS)}
                      </span>
                    </td>
                    <td className="px-6 py-5 font-semibold text-slate-800">
                      {customer.loyaltyPoints || 0}
                    </td>
                    <td className="px-6 py-5 text-slate-700">
                      {getCustomerOrderCount(customer.id)} đơn
                    </td>
                    <td className="px-6 py-5 font-semibold text-emerald-700">
                      {formatCurrency(getCustomerTotalSpent(customer.id))}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        {canUpdate && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCustomer(customer);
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
                            onClick={() => handleDelete(customer.id)}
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

      {isModalOpen && (
        <CustomerModal
          customer={editingCustomer}
          onSave={handleSave}
          onClose={() => {
            setIsModalOpen(false);
            setEditingCustomer(null);
          }}
        />
      )}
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
