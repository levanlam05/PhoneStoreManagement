export const STORAGE_KEYS = {
  authToken: "web2_auth_token",
  authUser: "web2_auth_user",
  authPermissions: "web2_auth_permissions",
  authRoles: "web2_auth_roles",
  cart: "web2_customer_cart",
  rememberedIdentifier: "web2_auth_remembered_identifier",
};

export const ROLES = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  SALES: "SALES",
  INVENTORY: "INVENTORY",
  CUSTOMER: "CUSTOMER",
};

export const PERMISSIONS = {
  DASHBOARD_VIEW: "DASHBOARD_VIEW",
  PROFILE_VIEW: "PROFILE_VIEW",
  PROFILE_UPDATE: "PROFILE_UPDATE",
  CART_MANAGE: "CART_MANAGE",
  MY_ORDER_CREATE: "MY_ORDER_CREATE",
  MY_ORDER_VIEW: "MY_ORDER_VIEW",
  MY_ORDER_CANCEL: "MY_ORDER_CANCEL",
  PRODUCT_VIEW: "PRODUCT_VIEW",
  PRODUCT_CREATE: "PRODUCT_CREATE",
  PRODUCT_UPDATE: "PRODUCT_UPDATE",
  PRODUCT_DELETE: "PRODUCT_DELETE",
  INVENTORY_VIEW: "INVENTORY_VIEW",
  IMPORT_CREATE: "IMPORT_CREATE",
  EXPORT_CREATE: "EXPORT_CREATE",
  INVENTORY_AUDIT: "INVENTORY_AUDIT",
  CUSTOMER_VIEW: "CUSTOMER_VIEW",
  CUSTOMER_CREATE: "CUSTOMER_CREATE",
  CUSTOMER_UPDATE: "CUSTOMER_UPDATE",
  CUSTOMER_DELETE: "CUSTOMER_DELETE",
  ORDER_VIEW: "ORDER_VIEW",
  ORDER_CREATE: "ORDER_CREATE",
  ORDER_UPDATE: "ORDER_UPDATE",
  ORDER_APPROVE: "ORDER_APPROVE",
  ORDER_DELETE: "ORDER_DELETE",
  STAFF_VIEW: "STAFF_VIEW",
  STAFF_SCHEDULE: "STAFF_SCHEDULE",
  STAFF_CREATE: "STAFF_CREATE",
  STAFF_UPDATE: "STAFF_UPDATE",
  STAFF_DELETE: "STAFF_DELETE",
  USER_CREATE: "USER_CREATE",
  USER_UPDATE: "USER_UPDATE",
  USER_DELETE: "USER_DELETE",
  ROLE_MANAGE: "ROLE_MANAGE",
  SYSTEM_CONFIG: "SYSTEM_CONFIG",
  REPORT_SALES_VIEW: "REPORT_SALES_VIEW",
  REPORT_FINANCE_VIEW: "REPORT_FINANCE_VIEW",
};

export const BACKOFFICE_ROLES = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.SALES,
  ROLES.INVENTORY,
];

export const BACKOFFICE_ACCESS_PERMISSIONS = [
  PERMISSIONS.DASHBOARD_VIEW,
  PERMISSIONS.PRODUCT_VIEW,
  PERMISSIONS.CUSTOMER_VIEW,
  PERMISSIONS.ORDER_VIEW,
  PERMISSIONS.INVENTORY_VIEW,
  PERMISSIONS.STAFF_VIEW,
  PERMISSIONS.USER_CREATE,
  PERMISSIONS.USER_UPDATE,
  PERMISSIONS.USER_DELETE,
  PERMISSIONS.REPORT_SALES_VIEW,
  PERMISSIONS.REPORT_FINANCE_VIEW,
];

export const ROLE_LABELS = {
  ADMIN: "Quản trị viên",
  MANAGER: "Quản lý cửa hàng",
  SALES: "Nhân viên bán hàng",
  INVENTORY: "Nhân viên kho",
  CUSTOMER: "Khách hàng",
};

export const ROLE_DESCRIPTIONS = {
  ADMIN:
    "Toàn quyền hệ thống, quản lý tài khoản, vai trò, cấu hình và báo cáo tài chính.",
  MANAGER:
    "Điều hành cửa hàng, theo dõi nhân sự, đơn hàng, tồn kho và báo cáo bán hàng.",
  SALES:
    "Chăm sóc khách hàng, lên đơn, cập nhật thông tin khách và xử lý bán hàng hàng ngày.",
  INVENTORY:
    "Theo dõi hàng hóa, nhập xuất tồn, kiểm kê và cập nhật dữ liệu kho.",
  CUSTOMER:
    "Mua hàng, quản lý hồ sơ, giỏ hàng và theo dõi đơn hàng cá nhân.",
};

export const USER_STATUS_LABELS = {
  ACTIVE: "Hoạt động",
  PENDING: "Chờ kích hoạt",
  LOCKED: "Đã khóa",
  INACTIVE: "Ngưng hoạt động",
};

export const EMPLOYEE_STATUS_LABELS = {
  ACTIVE: "Đang làm việc",
  INACTIVE: "Ngưng làm việc",
  ON_LEAVE: "Đang nghỉ phép",
};

export const ORDER_STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

export const ORDER_STATUS_OPTIONS = Object.keys(ORDER_STATUS_LABELS);

export function getStatusLabel(status, labels) {
  return labels[status] || status || "Không xác định";
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || role;
}

export function getRoleDescription(role) {
  return ROLE_DESCRIPTIONS[role] || "Vai trò hệ thống";
}

export function getInitials(name) {
  if (!name) {
    return "ND";
  }

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
