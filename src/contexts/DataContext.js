import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  adminBootstrapApi,
  customersApi,
  employeesApi,
  ordersApi,
  productsApi,
  reportsApi,
  usersApi,
} from "../services/api";
import { BACKOFFICE_ACCESS_PERMISSIONS } from "../utils/security";
import { useAuth } from "./AuthContext";

const DataContext = createContext(null);

const emptyReports = {
  revenue: [],
  inventory: [],
  users: { total: 0, active: 0, pending: 0, staff: 0 },
};

const emptyState = {
  employees: [],
  products: [],
  users: [],
  customers: [],
  orders: [],
  reports: emptyReports,
};

export function DataProvider({ children }) {
  const {
    hasAnyPermission,
    isAuthenticated,
    isBackofficeUser,
    loading: authLoading,
  } = useAuth();

  const canAccessBackoffice =
    isBackofficeUser || hasAnyPermission(BACKOFFICE_ACCESS_PERMISSIONS);

  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reports, setReports] = useState(emptyReports);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const resetState = useCallback(() => {
    setEmployees(emptyState.employees);
    setProducts(emptyState.products);
    setUsers(emptyState.users);
    setCustomers(emptyState.customers);
    setOrders(emptyState.orders);
    setReports(emptyState.reports);
    setError("");
    setLoading(false);
  }, []);

  const reloadData = useCallback(async () => {
    if (!canAccessBackoffice) {
      resetState();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await adminBootstrapApi.get();
      setEmployees(Array.isArray(data.employees) ? data.employees : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      setUsers(Array.isArray(data.users) ? data.users : []);
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setReports(data.reports || emptyReports);
    } catch (nextError) {
      setError(nextError.message || "Không thể tải dữ liệu quản trị.");
      throw nextError;
    } finally {
      setLoading(false);
    }
  }, [canAccessBackoffice, resetState]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated || !canAccessBackoffice) {
      resetState();
      return;
    }

    reloadData().catch(() => {});
  }, [
    authLoading,
    canAccessBackoffice,
    isAuthenticated,
    reloadData,
    resetState,
  ]);

  const refreshReports = useCallback(async () => {
    if (!canAccessBackoffice) {
      return;
    }

    try {
      const nextReports = await reportsApi.get();
      setReports(nextReports || emptyReports);
    } catch {
      // Giữ nguyên dữ liệu biểu đồ hiện tại nếu tải lại thất bại.
    }
  }, [canAccessBackoffice]);

  const runMutation = useCallback(
    async (task) => {
      setError("");
      const result = await task();
      await reloadData().catch(() => {});
      await refreshReports();
      return result;
    },
    [refreshReports, reloadData],
  );

  const value = useMemo(
    () => ({
      employees,
      products,
      users,
      customers,
      orders,
      reports,
      loading,
      error,
      reloadData,
      addEmployee: (employee) => runMutation(() => employeesApi.create(employee)),
      updateEmployee: (id, employee) =>
        runMutation(() => employeesApi.update(id, employee)),
      deleteEmployee: (id) => runMutation(() => employeesApi.remove(id)),
      addProduct: (product) => runMutation(() => productsApi.create(product)),
      updateProduct: (id, product) =>
        runMutation(() => productsApi.update(id, product)),
      deleteProduct: (id) => runMutation(() => productsApi.remove(id)),
      addUser: (user) => runMutation(() => usersApi.create(user)),
      updateUser: (id, user) => runMutation(() => usersApi.update(id, user)),
      deleteUser: (id) => runMutation(() => usersApi.remove(id)),
      addCustomer: (customer) => runMutation(() => customersApi.create(customer)),
      updateCustomer: (id, customer) =>
        runMutation(() => customersApi.update(id, customer)),
      deleteCustomer: (id) => runMutation(() => customersApi.remove(id)),
      updateOrder: (id, order) => runMutation(() => ordersApi.update(id, order)),
      deleteOrder: (id) => runMutation(() => ordersApi.remove(id)),
    }),
    [
      customers,
      employees,
      error,
      loading,
      orders,
      products,
      reloadData,
      reports,
      runMutation,
      users,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData phải được dùng bên trong DataProvider");
  }
  return context;
}
