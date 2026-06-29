import { STORAGE_KEYS } from "../utils/security";

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8081/api";

function readJsonStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function getStoredToken() {
  return localStorage.getItem(STORAGE_KEYS.authToken) || "";
}

export function setStoredSession({ token, user, roles, permissions }) {
  localStorage.setItem(STORAGE_KEYS.authToken, token || "");
  localStorage.setItem(STORAGE_KEYS.authUser, JSON.stringify(user || null));
  localStorage.setItem(STORAGE_KEYS.authRoles, JSON.stringify(roles || []));
  localStorage.setItem(
    STORAGE_KEYS.authPermissions,
    JSON.stringify(permissions || []),
  );
}

export function clearStoredSession() {
  localStorage.removeItem(STORAGE_KEYS.authToken);
  localStorage.removeItem(STORAGE_KEYS.authUser);
  localStorage.removeItem(STORAGE_KEYS.authRoles);
  localStorage.removeItem(STORAGE_KEYS.authPermissions);
}

export function getStoredSession() {
  return {
    token: getStoredToken(),
    user: readJsonStorage(STORAGE_KEYS.authUser, null),
    roles: readJsonStorage(STORAGE_KEYS.authRoles, []),
    permissions: readJsonStorage(STORAGE_KEYS.authPermissions, []),
  };
}

export function readCartStorage() {
  return readJsonStorage(STORAGE_KEYS.cart, []);
}

export function writeCartStorage(items) {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(items || []));
}

async function request(path, options = {}) {
  const { requiresAuth = true, headers, ...restOptions } = options;
  const token = getStoredToken();

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(requiresAuth && token
          ? { Authorization: `Bearer ${token}` }
          : {}),
        ...(headers || {}),
      },
      ...restOptions,
    });
  } catch {
    throw new Error(
      "Không thể kết nối tới backend Java. Hãy kiểm tra server API đang chạy ở cổng 8081.",
    );
  }

  const rawBody = await response.text();
  let responseData = null;

  if (rawBody) {
    try {
      responseData = JSON.parse(rawBody);
    } catch {
      responseData = rawBody;
    }
  }

  if (!response.ok) {
    let message = "Yêu cầu thất bại";

    if (responseData && typeof responseData === "object") {
      message = responseData.message || message;
    } else if (typeof responseData === "string" && responseData.trim()) {
      message = responseData;
    }

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204 || rawBody === "") {
    return null;
  }

  return responseData;
}

function createCrudResource(basePath) {
  return {
    list: () => request(basePath),
    create: (payload) =>
      request(basePath, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id, payload) =>
      request(`${basePath}/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    remove: (id) =>
      request(`${basePath}/${id}`, {
        method: "DELETE",
      }),
  };
}

export const authApi = {
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: payload.identifier || payload.username,
        password: payload.password,
      }),
      requiresAuth: false,
    }),
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: payload.name,
        contact: payload.contact,
        password: payload.password,
      }),
      requiresAuth: false,
    }),
  me: () => request("/auth/me"),
};

export const adminBootstrapApi = {
  get: () => request("/admin/bootstrap"),
};

export const reportsApi = {
  get: () => request("/admin/reports"),
};

export const employeesApi = createCrudResource("/admin/employees");
export const productsApi = createCrudResource("/admin/products");
export const usersApi = createCrudResource("/admin/users");
export const customersApi = createCrudResource("/admin/customers");
export const ordersApi = createCrudResource("/admin/orders");

export const storeApi = {
  listProducts: () =>
    request("/store/products", {
      requiresAuth: false,
    }),
  getProduct: (id) =>
    request(`/store/products/${id}`, {
      requiresAuth: false,
    }),
  chatbot: (message) =>
    request("/store/chatbot", {
      method: "POST",
      body: JSON.stringify({ message }),
      requiresAuth: false,
    }),
};

export const customerApi = {
  getProfile: () => request("/customer/profile"),
  updateProfile: (payload) =>
    request("/customer/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  changePassword: (payload) =>
    request("/customer/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  listOrders: () => request("/customer/orders"),
  createOrder: (payload) =>
    request("/customer/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancelOrder: (id) =>
    request(`/customer/orders/${id}/cancel`, {
      method: "PUT",
    }),
};
