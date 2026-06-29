import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { DataProvider } from "./contexts/DataContext";
import GuestRoute from "./components/auth/GuestRoute";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";
import CustomerLayout from "./layouts/CustomerLayout";
import LoginPage from "./pages/LoginPage";
import StorefrontPage from "./pages/StorefrontPage";
import CartPage from "./pages/CartPage";
import CustomerProfilePage from "./pages/CustomerProfilePage";
import CustomerOrdersPage from "./pages/CustomerOrdersPage";
import ForbiddenPage from "./pages/ForbiddenPage";
import Dashboard from "./pages/Dashboard";
import Statistics from "./pages/Statistics";
import EmployeePage from "./pages/EmployeePage";
import UsersPage from "./pages/Users";
import CustomersPage from "./pages/CustomersPage";
import ProductPage from "./pages/ProductPage";
import OrdersPage from "./pages/OrdersPage";
import ReportsPage from "./pages/Reports";
import { BACKOFFICE_ROLES, PERMISSIONS, ROLES } from "./utils/security";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <DataProvider>
            <Toaster position="top-right" />
            <Routes>
              <Route path="/forbidden" element={<ForbiddenPage />} />

              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
              </Route>

              <Route path="/" element={<CustomerLayout />}>
                <Route index element={<Navigate to="/store" replace />} />
                <Route path="store" element={<StorefrontPage />} />

                <Route
                  element={
                    <ProtectedRoute
                      permissions={[PERMISSIONS.CART_MANAGE]}
                      roles={[ROLES.CUSTOMER, ROLES.ADMIN]}
                    />
                  }
                >
                  <Route path="cart" element={<CartPage />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute
                      permissions={[PERMISSIONS.PROFILE_VIEW]}
                      roles={[ROLES.CUSTOMER, ROLES.ADMIN]}
                    />
                  }
                >
                  <Route path="profile" element={<CustomerProfilePage />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute
                      permissions={[PERMISSIONS.MY_ORDER_VIEW]}
                      roles={[ROLES.CUSTOMER, ROLES.ADMIN]}
                    />
                  }
                >
                  <Route path="my-orders" element={<CustomerOrdersPage />} />
                </Route>
              </Route>

              <Route
                element={
                  <ProtectedRoute
                    roles={BACKOFFICE_ROLES}
                    permissions={[PERMISSIONS.DASHBOARD_VIEW]}
                  />
                }
              >
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />

                  <Route
                    element={
                      <ProtectedRoute
                        roles={BACKOFFICE_ROLES}
                        permissions={[PERMISSIONS.INVENTORY_VIEW]}
                      />
                    }
                  >
                    <Route path="statistics" element={<Statistics />} />
                  </Route>

                  <Route
                    element={
                      <ProtectedRoute
                        roles={[ROLES.ADMIN, ROLES.MANAGER]}
                        permissions={[PERMISSIONS.STAFF_VIEW]}
                      />
                    }
                  >
                    <Route path="employees" element={<EmployeePage />} />
                  </Route>

                  <Route
                    element={
                      <ProtectedRoute
                        roles={[ROLES.ADMIN]}
                        permissions={[
                          PERMISSIONS.USER_CREATE,
                          PERMISSIONS.USER_UPDATE,
                          PERMISSIONS.USER_DELETE,
                        ]}
                      />
                    }
                  >
                    <Route path="users" element={<UsersPage />} />
                  </Route>

                  <Route
                    element={
                      <ProtectedRoute
                        roles={[ROLES.ADMIN, ROLES.SALES]}
                        permissions={[PERMISSIONS.CUSTOMER_VIEW]}
                      />
                    }
                  >
                    <Route path="customers" element={<CustomersPage />} />
                  </Route>

                  <Route
                    element={
                      <ProtectedRoute
                        roles={BACKOFFICE_ROLES}
                        permissions={[PERMISSIONS.PRODUCT_VIEW]}
                      />
                    }
                  >
                    <Route path="products" element={<ProductPage />} />
                  </Route>

                  <Route
                    element={
                      <ProtectedRoute
                        roles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.SALES]}
                        permissions={[PERMISSIONS.ORDER_VIEW]}
                      />
                    }
                  >
                    <Route path="orders" element={<OrdersPage />} />
                  </Route>

                  <Route
                    element={
                      <ProtectedRoute
                        roles={[ROLES.ADMIN, ROLES.MANAGER]}
                        permissions={[
                          PERMISSIONS.REPORT_SALES_VIEW,
                          PERMISSIONS.REPORT_FINANCE_VIEW,
                        ]}
                      />
                    }
                  >
                    <Route path="reports" element={<ReportsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/store" replace />} />
            </Routes>
          </DataProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
