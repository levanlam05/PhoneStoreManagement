package com.web2.backend.config;

import com.web2.backend.model.Employee;
import com.web2.backend.model.OrderEntity;
import com.web2.backend.model.OrderItem;
import com.web2.backend.model.PermissionEntity;
import com.web2.backend.model.Product;
import com.web2.backend.model.RoleEntity;
import com.web2.backend.model.UserAccount;
import com.web2.backend.repository.EmployeeRepository;
import com.web2.backend.repository.OrderRepository;
import com.web2.backend.repository.PermissionRepository;
import com.web2.backend.repository.ProductRepository;
import com.web2.backend.repository.RoleRepository;
import com.web2.backend.repository.UserAccountRepository;
import com.web2.backend.security.Permissions;
import com.web2.backend.util.PrefixedIdGenerator;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedData(
            PermissionRepository permissionRepository,
            RoleRepository roleRepository,
            UserAccountRepository userAccountRepository,
            ProductRepository productRepository,
            EmployeeRepository employeeRepository,
            OrderRepository orderRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate
    ) {
        return args -> {
            ensureProductSpecificationColumn(jdbcTemplate);
            seedRolesAndPermissions(permissionRepository, roleRepository);
            seedUsers(userAccountRepository, roleRepository, passwordEncoder);
            normalizeUserIds(userAccountRepository, jdbcTemplate);
            seedProducts(productRepository);
            seedEmployees(employeeRepository);
            seedOrders(orderRepository, userAccountRepository);
        };
    }

    private void ensureProductSpecificationColumn(JdbcTemplate jdbcTemplate) {
        Integer columnCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM information_schema.columns
                WHERE table_schema = DATABASE()
                  AND table_name = 'products'
                  AND column_name = 'technical_specifications'
                """,
                Integer.class
        );

        if (columnCount == null || columnCount == 0) {
            jdbcTemplate.execute("ALTER TABLE products ADD COLUMN technical_specifications TEXT");
        }
    }

    private void seedRolesAndPermissions(PermissionRepository permissionRepository, RoleRepository roleRepository) {
        Map<String, String> permissionDescriptions = buildPermissionDescriptions();

        for (Map.Entry<String, String> entry : permissionDescriptions.entrySet()) {
            PermissionEntity permission = permissionRepository.findByCode(entry.getKey()).orElseGet(PermissionEntity::new);
            permission.setCode(entry.getKey());
            permission.setDescription(entry.getValue());
            permissionRepository.save(permission);
        }

        Map<String, RoleSeed> roleSeeds = Map.of(
                "ADMIN",
                new RoleSeed("Quản trị viên hệ thống", Permissions.ALL),
                "CUSTOMER",
                new RoleSeed("Khách hàng", Permissions.CUSTOMER_PERMISSIONS),
                "SALES",
                new RoleSeed("Nhân viên bán hàng", Permissions.SALES_PERMISSIONS),
                "INVENTORY",
                new RoleSeed("Nhân viên kho", Permissions.INVENTORY_PERMISSIONS),
                "MANAGER",
                new RoleSeed("Quản lý cửa hàng", Permissions.MANAGER_PERMISSIONS)
        );

        for (Map.Entry<String, RoleSeed> entry : roleSeeds.entrySet()) {
            RoleEntity role = roleRepository.findByCode(entry.getKey()).orElseGet(RoleEntity::new);
            role.setCode(entry.getKey());
            role.setDescription(entry.getValue().description());
            role.setPermissions(new LinkedHashSet<>(
                    entry.getValue().permissions().stream()
                            .map(permissionCode -> permissionRepository.findByCode(permissionCode).orElseThrow())
                            .toList()
            ));
            roleRepository.save(role);
        }
    }

    private Map<String, String> buildPermissionDescriptions() {
        Map<String, String> descriptions = new LinkedHashMap<>();
        descriptions.put(Permissions.DASHBOARD_VIEW, "Xem khu vực tổng quan vận hành");
        descriptions.put(Permissions.PROFILE_VIEW, "Xem hồ sơ cá nhân");
        descriptions.put(Permissions.PROFILE_UPDATE, "Cập nhật hồ sơ cá nhân");
        descriptions.put(Permissions.CART_MANAGE, "Quản lý giỏ hàng");
        descriptions.put(Permissions.MY_ORDER_CREATE, "Tạo đơn hàng của chính mình");
        descriptions.put(Permissions.MY_ORDER_VIEW, "Xem đơn hàng của chính mình");
        descriptions.put(Permissions.MY_ORDER_CANCEL, "Hủy đơn hàng của chính mình khi đang chờ xác nhận");
        descriptions.put(Permissions.PRODUCT_VIEW, "Xem danh sách sản phẩm");
        descriptions.put(Permissions.PRODUCT_CREATE, "Thêm sản phẩm");
        descriptions.put(Permissions.PRODUCT_UPDATE, "Cập nhật sản phẩm");
        descriptions.put(Permissions.PRODUCT_DELETE, "Xóa sản phẩm");
        descriptions.put(Permissions.INVENTORY_VIEW, "Xem báo cáo tồn kho");
        descriptions.put(Permissions.IMPORT_CREATE, "Tạo phiếu nhập kho");
        descriptions.put(Permissions.EXPORT_CREATE, "Tạo phiếu xuất kho");
        descriptions.put(Permissions.INVENTORY_AUDIT, "Tạo phiếu kiểm kê");
        descriptions.put(Permissions.CUSTOMER_VIEW, "Xem danh sách khách hàng");
        descriptions.put(Permissions.CUSTOMER_CREATE, "Thêm khách hàng");
        descriptions.put(Permissions.CUSTOMER_UPDATE, "Cập nhật khách hàng");
        descriptions.put(Permissions.CUSTOMER_DELETE, "Xóa khách hàng");
        descriptions.put(Permissions.ORDER_VIEW, "Xem đơn hàng");
        descriptions.put(Permissions.ORDER_CREATE, "Tạo đơn hàng");
        descriptions.put(Permissions.ORDER_UPDATE, "Cập nhật đơn hàng");
        descriptions.put(Permissions.ORDER_APPROVE, "Duyệt đơn hàng");
        descriptions.put(Permissions.ORDER_DELETE, "Xóa đơn hàng");
        descriptions.put(Permissions.STAFF_VIEW, "Xem danh sách nhân sự");
        descriptions.put(Permissions.STAFF_SCHEDULE, "Xếp ca làm việc");
        descriptions.put(Permissions.STAFF_CREATE, "Thêm nhân sự");
        descriptions.put(Permissions.STAFF_UPDATE, "Cập nhật nhân sự");
        descriptions.put(Permissions.STAFF_DELETE, "Xóa nhân sự");
        descriptions.put(Permissions.USER_CREATE, "Tạo tài khoản hệ thống");
        descriptions.put(Permissions.USER_UPDATE, "Cập nhật tài khoản hệ thống");
        descriptions.put(Permissions.USER_DELETE, "Xóa hoặc khóa tài khoản hệ thống");
        descriptions.put(Permissions.ROLE_MANAGE, "Quản lý vai trò và cấp quyền");
        descriptions.put(Permissions.SYSTEM_CONFIG, "Chỉnh sửa cấu hình hệ thống");
        descriptions.put(Permissions.REPORT_SALES_VIEW, "Xem báo cáo bán hàng");
        descriptions.put(Permissions.REPORT_FINANCE_VIEW, "Xem báo cáo tài chính");
        return descriptions;
    }

    private void seedUsers(UserAccountRepository userAccountRepository, RoleRepository roleRepository, PasswordEncoder passwordEncoder) {
        ensureUser(
                userAccountRepository,
                roleRepository,
                passwordEncoder,
                "U001",
                "admin",
                "123456",
                "Quản trị viên",
                "admin@example.com",
                "0900000001",
                "Hà Nội",
                "ACTIVE",
                0,
                List.of("ADMIN")
        );

        ensureUser(
                userAccountRepository,
                roleRepository,
                passwordEncoder,
                "U002",
                "manager",
                "123456",
                "Quản lý cửa hàng",
                "manager@example.com",
                "0900000002",
                "Huế",
                "ACTIVE",
                0,
                List.of("MANAGER")
        );

        ensureUser(
                userAccountRepository,
                roleRepository,
                passwordEncoder,
                "U003",
                "sales",
                "123456",
                "Nhân viên bán hàng",
                "sales@example.com",
                "0900000003",
                "Đà Nẵng",
                "ACTIVE",
                0,
                List.of("SALES")
        );

        ensureUser(
                userAccountRepository,
                roleRepository,
                passwordEncoder,
                "U004",
                "inventory",
                "123456",
                "Nhân viên kho",
                "inventory@example.com",
                "0900000004",
                "Quảng Bình",
                "ACTIVE",
                0,
                List.of("INVENTORY")
        );

        ensureUser(
                userAccountRepository,
                roleRepository,
                passwordEncoder,
                "U005",
                "customer",
                "123456",
                "Nguyễn Văn C",
                "customer@example.com",
                "0912345678",
                "TP.HCM",
                "ACTIVE",
                29,
                List.of("CUSTOMER")
        );

        ensureUser(
                userAccountRepository,
                roleRepository,
                passwordEncoder,
                "U006",
                "customer2",
                "123456",
                "Trần Thị D",
                "customer2@example.com",
                "0987654321",
                "Đà Nẵng",
                "ACTIVE",
                24,
                List.of("CUSTOMER")
        );
    }

    private void ensureUser(
            UserAccountRepository userAccountRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            String id,
            String username,
            String rawPassword,
            String name,
            String email,
            String phone,
            String address,
            String status,
            Integer loyaltyPoints,
            List<String> roleCodes
    ) {
        UserAccount user = userAccountRepository.findByUsernameIgnoreCase(username).orElseGet(UserAccount::new);
        if (user.getId() == null) {
            user.setId(id);
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
        }
        user.setUsername(username);
        user.setName(name);
        user.setEmail(email);
        user.setPhone(phone);
        user.setAddress(address);
        user.setStatus(status);
        user.setLoyaltyPoints(loyaltyPoints);
        user.setRoles(new LinkedHashSet<>(
                roleCodes.stream().map(code -> roleRepository.findByCode(code).orElseThrow()).toList()
        ));
        userAccountRepository.save(user);
    }

    private void normalizeUserIds(UserAccountRepository userAccountRepository, JdbcTemplate jdbcTemplate) {
        List<UserAccount> users = userAccountRepository.findAll().stream()
                .sorted(Comparator
                        .comparing(UserAccount::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(UserAccount::getId))
                .toList();

        int maxNumericId = users.stream()
                .map(UserAccount::getId)
                .filter(id -> PrefixedIdGenerator.isStandardId("U", id))
                .map(id -> Integer.parseInt(id.substring(1)))
                .max(Integer::compareTo)
                .orElse(0);

        boolean hasInvalidUserId = users.stream()
                .anyMatch(user -> !PrefixedIdGenerator.isStandardId("U", user.getId()));

        if (!hasInvalidUserId) {
            return;
        }

        jdbcTemplate.execute("SET FOREIGN_KEY_CHECKS = 0");
        try {
            for (UserAccount user : users) {
                if (PrefixedIdGenerator.isStandardId("U", user.getId())) {
                    continue;
                }

                String oldId = user.getId();
                String newId = "U%03d".formatted(++maxNumericId);
                jdbcTemplate.update("UPDATE user_has_roles SET user_id = ? WHERE user_id = ?", newId, oldId);
                jdbcTemplate.update("UPDATE orders SET user_id = ? WHERE user_id = ?", newId, oldId);
                jdbcTemplate.update("UPDATE users SET id = ? WHERE id = ?", newId, oldId);
            }
        } finally {
            jdbcTemplate.execute("SET FOREIGN_KEY_CHECKS = 1");
        }
    }

    private void seedProducts(ProductRepository productRepository) {
        List<Product> seedProducts = List.of(
                buildProduct(
                        "SP001",
                        "iPhone 15 Pro Max 256GB",
                        "Apple",
                        29500000L,
                        15,
                        "Điện thoại",
                        "Flagship cao cấp của Apple với thiết kế titan và camera zoom mạnh.",
                        "https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=1200&q=80"
                ),
                buildProduct(
                        "SP002",
                        "Samsung Galaxy S24 Ultra",
                        "Samsung",
                        31990000L,
                        8,
                        "Điện thoại",
                        "Flagship màn hình lớn, bút S-Pen và hiệu năng chụp ảnh ấn tượng.",
                        "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=1200&q=80"
                ),
                buildProduct(
                        "SP003",
                        "Xiaomi 14 Pro 5G",
                        "Xiaomi",
                        22500000L,
                        6,
                        "Điện thoại",
                        "Mẫu máy cận cao cấp, sạc nhanh và cấu hình mạnh cho nhu cầu toàn diện.",
                        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=1200&q=80"
                )
        );

        if (productRepository.count() == 0) {
            productRepository.saveAll(seedProducts);
            return;
        }

        for (Product seedProduct : seedProducts) {
            productRepository.findById(seedProduct.getId()).ifPresent(existing -> {
                if (existing.getImageUrl() == null || existing.getImageUrl().isBlank()) {
                    existing.setImageUrl(seedProduct.getImageUrl());
                    productRepository.save(existing);
                }
                if (existing.getTechnicalSpecifications() == null || existing.getTechnicalSpecifications().isBlank()) {
                    existing.setTechnicalSpecifications(seedProduct.getTechnicalSpecifications());
                    productRepository.save(existing);
                }
            });
        }
    }

    private void seedEmployees(EmployeeRepository employeeRepository) {
        if (employeeRepository.count() > 0) {
            return;
        }
        employeeRepository.saveAll(List.of(
                buildEmployee("NV001", "Lâm Trần", "Quản trị viên", "Điều hành", "ACTIVE"),
                buildEmployee("NV002", "Ngọc Anh", "Nhân viên bán hàng", "Kinh doanh", "ACTIVE"),
                buildEmployee("NV003", "Minh Đức", "Nhân viên kho", "Kho hàng", "INACTIVE")
        ));
    }

    private void seedOrders(OrderRepository orderRepository, UserAccountRepository userAccountRepository) {
        if (orderRepository.count() > 0) {
            return;
        }
        UserAccount customer = userAccountRepository.findByUsernameIgnoreCase("customer").orElseThrow();
        UserAccount customer2 = userAccountRepository.findByUsernameIgnoreCase("customer2").orElseThrow();

        OrderEntity order1 = new OrderEntity();
        order1.setUserId(customer.getId());
        order1.setCustomerName(customer.getName());
        order1.setCustomerPhone(customer.getPhone());
        order1.setTotalAmount(29990000L);
        order1.setStatus("COMPLETED");
        order1.setNotes("Giao hàng tận nơi");
        OrderItem order1Item = new OrderItem();
        order1Item.setProductId("SP001");
        order1Item.setProductName("iPhone 15 Pro Max 256GB");
        order1Item.setQuantity(1);
        order1Item.setPrice(29990000L);
        order1Item.setOrder(order1);
        order1.setItems(List.of(order1Item));

        OrderEntity order2 = new OrderEntity();
        order2.setUserId(customer2.getId());
        order2.setCustomerName(customer2.getName());
        order2.setCustomerPhone(customer2.getPhone());
        order2.setTotalAmount(24990000L);
        order2.setStatus("SHIPPING");
        order2.setNotes("Khách yêu cầu gọi trước khi giao");
        OrderItem order2Item = new OrderItem();
        order2Item.setProductId("SP002");
        order2Item.setProductName("Samsung Galaxy S24 Ultra");
        order2Item.setQuantity(1);
        order2Item.setPrice(24990000L);
        order2Item.setOrder(order2);
        order2.setItems(List.of(order2Item));

        orderRepository.saveAll(List.of(order1, order2));
    }

    private Product buildProduct(String id, String name, String brand, Long price, Integer stock, String category, String description, String imageUrl) {
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        product.setBrand(brand);
        product.setPrice(price);
        product.setStock(stock);
        product.setCategory(category);
        product.setDescription(description);
        product.setImageUrl(imageUrl);
        product.setTechnicalSpecifications(defaultTechnicalSpecifications());
        return product;
    }

    private String defaultTechnicalSpecifications() {
        return """
                [
                  {"title":"Hiệu năng","rows":[{"label":"CPU","value":"8 nhân"},{"label":"Chipset","value":"Flagship thế hệ mới"},{"label":"GPU","value":"GPU tích hợp hiệu năng cao"}]},
                  {"title":"Bộ nhớ","rows":[{"label":"Dung lượng RAM","value":"8 GB"},{"label":"Bộ nhớ trong","value":"256GB"}]},
                  {"title":"Màn hình","rows":[{"label":"Tính năng màn hình","value":"HDR, tần số quét cao"},{"label":"Kích thước màn hình","value":"6.7 inch"},{"label":"Công nghệ màn hình","value":"OLED"}]},
                  {"title":"Camera sau","rows":[{"label":"Camera chính","value":"48MP"},{"label":"Quay video","value":"4K"}]},
                  {"title":"Camera trước","rows":[{"label":"Độ phân giải","value":"12MP"}]},
                  {"title":"Pin & Sạc","rows":[{"label":"Dung lượng pin","value":"Pin dùng cả ngày"},{"label":"Công suất sạc","value":"Sạc nhanh"}]},
                  {"title":"Kết nối","rows":[{"label":"Kết nối Wifi","value":"Wi-Fi 6/7"},{"label":"Bluetooth","value":"5.3"},{"label":"Hỗ trợ mạng","value":"4G LTE, 5G"},{"label":"Thẻ sim","value":"Nano SIM và eSIM"},{"label":"NFC","value":"Có"}]},
                  {"title":"Thiết kế & Chất liệu","rows":[{"label":"Chất liệu mặt lưng","value":"Kính cường lực"},{"label":"Chất liệu khung viền","value":"Kim loại cao cấp"}]},
                  {"title":"Hệ điều hành","rows":[{"label":"Hệ điều hành","value":"Phiên bản mới nhất"}]}
                ]
                """;
    }

    private Employee buildEmployee(String id, String name, String role, String department, String status) {
        Employee employee = new Employee();
        employee.setId(id);
        employee.setName(name);
        employee.setRole(role);
        employee.setDepartment(department);
        employee.setStatus(status);
        employee.setResume("Hồ sơ nhân sự");
        return employee;
    }

    private record RoleSeed(String description, List<String> permissions) {
    }
}
