package com.web2.backend.security;

import java.util.List;

public final class Permissions {

    private Permissions() {
    }

    // Shared / app-level
    public static final String DASHBOARD_VIEW = "DASHBOARD_VIEW";

    // Customer
    public static final String PROFILE_VIEW = "PROFILE_VIEW";
    public static final String PROFILE_UPDATE = "PROFILE_UPDATE";
    public static final String CART_MANAGE = "CART_MANAGE";
    public static final String MY_ORDER_CREATE = "MY_ORDER_CREATE";
    public static final String MY_ORDER_VIEW = "MY_ORDER_VIEW";
    public static final String MY_ORDER_CANCEL = "MY_ORDER_CANCEL";

    // Product / inventory
    public static final String PRODUCT_VIEW = "PRODUCT_VIEW";
    public static final String PRODUCT_CREATE = "PRODUCT_CREATE";
    public static final String PRODUCT_UPDATE = "PRODUCT_UPDATE";
    public static final String PRODUCT_DELETE = "PRODUCT_DELETE";
    public static final String INVENTORY_VIEW = "INVENTORY_VIEW";
    public static final String IMPORT_CREATE = "IMPORT_CREATE";
    public static final String EXPORT_CREATE = "EXPORT_CREATE";
    public static final String INVENTORY_AUDIT = "INVENTORY_AUDIT";

    // Customer CRM
    public static final String CUSTOMER_VIEW = "CUSTOMER_VIEW";
    public static final String CUSTOMER_CREATE = "CUSTOMER_CREATE";
    public static final String CUSTOMER_UPDATE = "CUSTOMER_UPDATE";
    public static final String CUSTOMER_DELETE = "CUSTOMER_DELETE";

    // Orders
    public static final String ORDER_VIEW = "ORDER_VIEW";
    public static final String ORDER_CREATE = "ORDER_CREATE";
    public static final String ORDER_UPDATE = "ORDER_UPDATE";
    public static final String ORDER_APPROVE = "ORDER_APPROVE";
    public static final String ORDER_DELETE = "ORDER_DELETE";

    // Staff
    public static final String STAFF_VIEW = "STAFF_VIEW";
    public static final String STAFF_SCHEDULE = "STAFF_SCHEDULE";
    public static final String STAFF_CREATE = "STAFF_CREATE";
    public static final String STAFF_UPDATE = "STAFF_UPDATE";
    public static final String STAFF_DELETE = "STAFF_DELETE";

    // Users / system
    public static final String USER_CREATE = "USER_CREATE";
    public static final String USER_UPDATE = "USER_UPDATE";
    public static final String USER_DELETE = "USER_DELETE";
    public static final String ROLE_MANAGE = "ROLE_MANAGE";
    public static final String SYSTEM_CONFIG = "SYSTEM_CONFIG";

    // Reports
    public static final String REPORT_SALES_VIEW = "REPORT_SALES_VIEW";
    public static final String REPORT_FINANCE_VIEW = "REPORT_FINANCE_VIEW";

    public static final List<String> ALL = List.of(
            DASHBOARD_VIEW,
            PROFILE_VIEW,
            PROFILE_UPDATE,
            CART_MANAGE,
            MY_ORDER_CREATE,
            MY_ORDER_VIEW,
            MY_ORDER_CANCEL,
            PRODUCT_VIEW,
            PRODUCT_CREATE,
            PRODUCT_UPDATE,
            PRODUCT_DELETE,
            INVENTORY_VIEW,
            IMPORT_CREATE,
            EXPORT_CREATE,
            INVENTORY_AUDIT,
            CUSTOMER_VIEW,
            CUSTOMER_CREATE,
            CUSTOMER_UPDATE,
            CUSTOMER_DELETE,
            ORDER_VIEW,
            ORDER_CREATE,
            ORDER_UPDATE,
            ORDER_APPROVE,
            ORDER_DELETE,
            STAFF_VIEW,
            STAFF_SCHEDULE,
            STAFF_CREATE,
            STAFF_UPDATE,
            STAFF_DELETE,
            USER_CREATE,
            USER_UPDATE,
            USER_DELETE,
            ROLE_MANAGE,
            SYSTEM_CONFIG,
            REPORT_SALES_VIEW,
            REPORT_FINANCE_VIEW
    );

    public static final List<String> CUSTOMER_PERMISSIONS = List.of(
            PROFILE_VIEW,
            PROFILE_UPDATE,
            CART_MANAGE,
            MY_ORDER_CREATE,
            MY_ORDER_VIEW,
            MY_ORDER_CANCEL
    );

    public static final List<String> SALES_PERMISSIONS = List.of(
            DASHBOARD_VIEW,
            PRODUCT_VIEW,
            CUSTOMER_VIEW,
            CUSTOMER_CREATE,
            CUSTOMER_UPDATE,
            ORDER_VIEW,
            ORDER_CREATE,
            ORDER_UPDATE
    );

    public static final List<String> INVENTORY_PERMISSIONS = List.of(
            DASHBOARD_VIEW,
            PRODUCT_VIEW,
            PRODUCT_CREATE,
            PRODUCT_UPDATE,
            INVENTORY_VIEW,
            IMPORT_CREATE,
            EXPORT_CREATE,
            INVENTORY_AUDIT
    );

    public static final List<String> MANAGER_PERMISSIONS = List.of(
            DASHBOARD_VIEW,
            PRODUCT_VIEW,
            PRODUCT_UPDATE,
            INVENTORY_VIEW,
            ORDER_VIEW,
            ORDER_UPDATE,
            ORDER_APPROVE,
            ORDER_DELETE,
            STAFF_VIEW,
            STAFF_SCHEDULE,
            REPORT_SALES_VIEW
    );
}
