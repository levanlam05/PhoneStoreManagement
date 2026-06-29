package com.web2.backend.service;

import com.web2.backend.dto.AdminUserRequest;
import com.web2.backend.dto.BootstrapResponse;
import com.web2.backend.dto.ReportsResponse;
import com.web2.backend.dto.UserView;
import com.web2.backend.model.Employee;
import com.web2.backend.model.EmployeeResumeHistory;
import com.web2.backend.model.OrderEntity;
import com.web2.backend.model.OrderItem;
import com.web2.backend.model.PermissionEntity;
import com.web2.backend.model.Product;
import com.web2.backend.model.RoleEntity;
import com.web2.backend.model.UserAccount;
import com.web2.backend.repository.EmployeeRepository;
import com.web2.backend.repository.OrderRepository;
import com.web2.backend.repository.ProductRepository;
import com.web2.backend.repository.RoleRepository;
import com.web2.backend.repository.UserAccountRepository;
import com.web2.backend.security.Permissions;
import com.web2.backend.util.PrefixedIdGenerator;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class AdminPortalService {

    private final EmployeeRepository employeeRepository;
    private final ProductRepository productRepository;
    private final UserAccountRepository userAccountRepository;
    private final OrderRepository orderRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserViewMapper userViewMapper;

    public AdminPortalService(
            EmployeeRepository employeeRepository,
            ProductRepository productRepository,
            UserAccountRepository userAccountRepository,
            OrderRepository orderRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            UserViewMapper userViewMapper
    ) {
        this.employeeRepository = employeeRepository;
        this.productRepository = productRepository;
        this.userAccountRepository = userAccountRepository;
        this.orderRepository = orderRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.userViewMapper = userViewMapper;
    }

    public BootstrapResponse getBootstrap(String currentUserId) {
        UserAccount currentUser = loadUser(currentUserId);
        return new BootstrapResponse(
                canAccess(currentUser, Permissions.STAFF_VIEW, Permissions.STAFF_SCHEDULE, Permissions.STAFF_CREATE, Permissions.STAFF_UPDATE, Permissions.STAFF_DELETE)
                        ? getEmployees()
                        : List.of(),
                canAccess(currentUser, Permissions.PRODUCT_VIEW, Permissions.PRODUCT_CREATE, Permissions.PRODUCT_UPDATE, Permissions.PRODUCT_DELETE, Permissions.INVENTORY_VIEW)
                        ? getProducts()
                        : List.of(),
                canAccess(currentUser, Permissions.USER_CREATE, Permissions.USER_UPDATE, Permissions.USER_DELETE, Permissions.ROLE_MANAGE)
                        ? getUsers()
                        : List.of(),
                canAccess(currentUser, Permissions.CUSTOMER_VIEW, Permissions.CUSTOMER_CREATE, Permissions.CUSTOMER_UPDATE, Permissions.CUSTOMER_DELETE)
                        ? getCustomers()
                        : List.of(),
                canAccess(currentUser, Permissions.ORDER_VIEW, Permissions.ORDER_CREATE, Permissions.ORDER_UPDATE, Permissions.ORDER_APPROVE, Permissions.ORDER_DELETE)
                        ? getOrders()
                        : List.of(),
                buildReports(currentUserId),
                userViewMapper.toView(currentUser)
        );
    }

    public ReportsResponse buildReports(String currentUserId) {
        UserAccount currentUser = loadUser(currentUserId);
        List<OrderEntity> orders = orderRepository.findAll();
        List<Product> products = productRepository.findAll();
        List<UserAccount> users = userAccountRepository.findAll();

        List<ReportsResponse.RevenuePoint> revenue = List.of();
        if (canAccess(currentUser, Permissions.REPORT_SALES_VIEW, Permissions.REPORT_FINANCE_VIEW)) {
            Map<YearMonth, Long> revenueByMonth = new LinkedHashMap<>();
            orders.stream()
                    .filter(order -> "COMPLETED".equals(order.getStatus()))
                    .forEach(order -> revenueByMonth.merge(
                            YearMonth.from(order.getOrderDate()),
                            defaultLong(order.getTotalAmount()),
                            Long::sum
                    ));

            revenue = revenueByMonth.entrySet().stream()
                    .sorted(Map.Entry.comparingByKey())
                    .map(entry -> new ReportsResponse.RevenuePoint(entry.getKey().atDay(1).toString(), entry.getValue()))
                    .toList();
        }

        List<ReportsResponse.InventoryPoint> inventory = List.of();
        if (canAccess(currentUser, Permissions.INVENTORY_VIEW, Permissions.REPORT_FINANCE_VIEW)) {
            Map<String, ReportsResponse.InventoryPoint> inventoryMap = new LinkedHashMap<>();
            for (Product product : products) {
                ReportsResponse.InventoryPoint current = inventoryMap.get(product.getBrand());
                int currentStock = current == null ? 0 : current.stock();
                long currentValue = current == null ? 0L : current.value();
                inventoryMap.put(
                        product.getBrand(),
                        new ReportsResponse.InventoryPoint(
                                product.getBrand(),
                                currentStock + defaultInt(product.getStock()),
                                currentValue + (long) defaultInt(product.getStock()) * defaultLong(product.getPrice())
                        )
                );
            }
            inventory = new ArrayList<>(inventoryMap.values());
        }

        ReportsResponse.UserStats userStats = new ReportsResponse.UserStats(0, 0, 0, 0);
        if (canAccess(currentUser, Permissions.USER_CREATE, Permissions.USER_UPDATE, Permissions.USER_DELETE, Permissions.STAFF_VIEW, Permissions.REPORT_FINANCE_VIEW)) {
            userStats = new ReportsResponse.UserStats(
                    users.size(),
                    users.stream().filter(user -> "ACTIVE".equals(user.getStatus())).count(),
                    users.stream().filter(user -> "PENDING".equals(user.getStatus())).count(),
                    users.stream().filter(user -> !user.getRoles().stream().anyMatch(role -> "CUSTOMER".equals(role.getCode()))).count()
            );
        }

        return new ReportsResponse(revenue, inventory, userStats);
    }

    public List<Employee> getEmployees() {
        return employeeRepository.findAll().stream().sorted(Comparator.comparing(Employee::getId)).toList();
    }

    public Employee createEmployee(Employee input) {
        input.setId(PrefixedIdGenerator.nextPrefixedId("NV", employeeRepository.findAll().stream().map(Employee::getId).toList()));
        appendResumeHistoryIfNeeded(input, null, input.getResume());
        return employeeRepository.save(input);
    }

    public Employee updateEmployee(String id, Employee input) {
        Employee existing = employeeRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy nhân viên."));
        String previousResume = existing.getResume();
        existing.setName(input.getName());
        existing.setRole(input.getRole());
        existing.setDepartment(input.getDepartment());
        existing.setStatus(input.getStatus());
        existing.setAvatar(input.getAvatar());
        existing.setResume(input.getResume());
        appendResumeHistoryIfNeeded(existing, previousResume, input.getResume());
        return employeeRepository.save(existing);
    }

    public void deleteEmployee(String id) {
        employeeRepository.deleteById(id);
    }

    public List<Product> getProducts() {
        return productRepository.findAll().stream().sorted(Comparator.comparing(Product::getId)).toList();
    }

    public Product createProduct(Product input) {
        input.setId(PrefixedIdGenerator.nextPrefixedId("SP", productRepository.findAll().stream().map(Product::getId).toList()));
        if (input.getFlashSaleEnabled() == null) {
            input.setFlashSaleEnabled(false);
        }
        return productRepository.save(input);
    }

    public Product updateProduct(String id, Product input) {
        Product existing = productRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy sản phẩm."));
        existing.setName(input.getName());
        existing.setBrand(input.getBrand());
        existing.setPrice(input.getPrice());
        existing.setStock(input.getStock());
        existing.setCategory(input.getCategory());
        existing.setDescription(input.getDescription());
        existing.setImageUrl(input.getImageUrl());
        existing.setTechnicalSpecifications(input.getTechnicalSpecifications());
        existing.setFlashSaleEnabled(Boolean.TRUE.equals(input.getFlashSaleEnabled()));
        existing.setFlashSalePercent(input.getFlashSalePercent());
        existing.setFlashSalePrice(input.getFlashSalePrice());
        existing.setFlashSaleStartAt(input.getFlashSaleStartAt());
        existing.setFlashSaleEndAt(input.getFlashSaleEndAt());
        return productRepository.save(existing);
    }

    public void deleteProduct(String id) {
        productRepository.deleteById(id);
    }

    public List<UserView> getUsers() {
        return userAccountRepository.findAll().stream()
                .sorted(Comparator.comparing(UserAccount::getId))
                .map(userViewMapper::toView)
                .toList();
    }

    public List<UserView> getCustomers() {
        return userAccountRepository.findByRolesCode("CUSTOMER").stream()
                .sorted(Comparator.comparing(UserAccount::getId))
                .map(userViewMapper::toView)
                .toList();
    }

    public UserView createUser(AdminUserRequest request) {
        UserAccount user = new UserAccount();
        user.setId(PrefixedIdGenerator.nextPrefixedId("U", userAccountRepository.findAll().stream().map(UserAccount::getId).toList()));
        applyUserRequest(user, request, true);
        return userViewMapper.toView(userAccountRepository.save(user));
    }

    public UserView updateUser(String id, AdminUserRequest request) {
        UserAccount existing = loadUser(id);
        applyUserRequest(existing, request, false);
        return userViewMapper.toView(userAccountRepository.save(existing));
    }

    public void deleteUser(String id) {
        userAccountRepository.deleteById(id);
    }

    public UserView createCustomer(AdminUserRequest request) {
        AdminUserRequest customerRequest = new AdminUserRequest(
                request.username(),
                request.password(),
                request.name(),
                request.email(),
                request.phone(),
                request.address(),
                request.status(),
                request.loyaltyPoints(),
                List.of("CUSTOMER")
        );
        return createUser(customerRequest);
    }

    public UserView updateCustomer(String id, AdminUserRequest request) {
        AdminUserRequest customerRequest = new AdminUserRequest(
                request.username(),
                request.password(),
                request.name(),
                request.email(),
                request.phone(),
                request.address(),
                request.status(),
                request.loyaltyPoints(),
                List.of("CUSTOMER")
        );
        return updateUser(id, customerRequest);
    }

    public List<OrderEntity> getOrders() {
        return orderRepository.findAll().stream().sorted(Comparator.comparing(OrderEntity::getId)).toList();
    }

    public OrderEntity updateOrder(Long id, OrderEntity input) {
        OrderEntity existing = orderRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy đơn hàng."));
        existing.setStatus(input.getStatus() != null ? input.getStatus() : existing.getStatus());
        existing.setDeliveryDate(input.getDeliveryDate());
        existing.setNotes(input.getNotes());
        OrderEntity saved = orderRepository.save(existing);
        recalculateCustomerStats();
        return saved;
    }

    public void deleteOrder(Long id) {
        OrderEntity existing = orderRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy đơn hàng."));
        restoreStock(existing.getItems());
        orderRepository.delete(existing);
        recalculateCustomerStats();
    }

    private void applyUserRequest(UserAccount user, AdminUserRequest request, boolean creating) {
        String username = firstNonBlank(request.username(), request.email()).trim();
        String email = firstNonBlank(request.email(), "").trim();

        if (username.isBlank()) {
            throw new IllegalArgumentException("Tên đăng nhập không được để trống.");
        }
        if (email.isBlank()) {
            throw new IllegalArgumentException("Email không được để trống.");
        }
        if (firstNonBlank(request.name(), "").trim().isBlank()) {
            throw new IllegalArgumentException("Họ và tên không được để trống.");
        }

        validateUniqueAccount(user.getId(), username, email);

        user.setUsername(username);
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPhone(request.phone());
        user.setAddress(request.address());
        user.setStatus(firstNonBlank(request.status(), "ACTIVE"));
        user.setLoyaltyPoints(request.loyaltyPoints() == null ? 0 : request.loyaltyPoints());

        if (creating) {
            user.setPasswordHash(passwordEncoder.encode(firstNonBlank(request.password(), "123456")));
        } else if (request.password() != null && !request.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }

        user.setRoles(resolveRoles(request.roles()));
    }

    private void validateUniqueAccount(String currentUserId, String username, String email) {
        userAccountRepository.findByUsernameIgnoreCase(username)
                .filter(existing -> !existing.getId().equals(currentUserId))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("Tên đăng nhập đã tồn tại.");
                });

        userAccountRepository.findByEmailIgnoreCase(email)
                .filter(existing -> !existing.getId().equals(currentUserId))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("Email đã tồn tại.");
                });
    }

    private Set<RoleEntity> resolveRoles(List<String> requestedRoles) {
        List<String> roleCodes = (requestedRoles == null || requestedRoles.isEmpty())
                ? List.of("CUSTOMER")
                : requestedRoles;

        return roleCodes.stream()
                .filter(role -> role != null && !role.isBlank())
                .map(String::trim)
                .map(this::loadRole)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private RoleEntity loadRole(String roleCode) {
        return roleRepository.findByCode(roleCode)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy vai trò: " + roleCode));
    }

    private UserAccount loadUser(String userId) {
        return userAccountRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("Không tìm thấy người dùng."));
    }

    private boolean canAccess(UserAccount user, String... requiredPermissions) {
        if (isAdmin(user)) {
            return true;
        }
        Set<String> permissionCodes = extractPermissionCodes(user);
        for (String permission : requiredPermissions) {
            if (permissionCodes.contains(permission)) {
                return true;
            }
        }
        return false;
    }

    private boolean isAdmin(UserAccount user) {
        return user.getRoles().stream().anyMatch(role -> "ADMIN".equals(role.getCode()));
    }

    private Set<String> extractPermissionCodes(UserAccount user) {
        return user.getRoles().stream()
                .flatMap(role -> role.getPermissions().stream())
                .map(PermissionEntity::getCode)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private void recalculateCustomerStats() {
        List<OrderEntity> orders = orderRepository.findAll();
        userAccountRepository.findByRolesCode("CUSTOMER").forEach(user -> {
            long completedTotal = orders.stream()
                    .filter(order -> user.getId().equals(order.getUserId()))
                    .filter(order -> "COMPLETED".equals(order.getStatus()))
                    .mapToLong(order -> defaultLong(order.getTotalAmount()))
                    .sum();
            user.setLoyaltyPoints((int) (completedTotal / 1_000_000));
            userAccountRepository.save(user);
        });
    }

    private void restoreStock(List<OrderItem> items) {
        for (OrderItem item : items) {
            productRepository.findById(item.getProductId()).ifPresent(product -> {
                product.setStock(defaultInt(product.getStock()) + defaultInt(item.getQuantity()));
                productRepository.save(product);
            });
        }
    }

    private void appendResumeHistoryIfNeeded(Employee employee, String previousResume, String nextResume) {
        String normalizedPrevious = previousResume == null ? "" : previousResume.trim();
        String normalizedNext = nextResume == null ? "" : nextResume.trim();
        if (normalizedNext.isEmpty() || normalizedPrevious.equals(normalizedNext)) {
            return;
        }
        EmployeeResumeHistory history = new EmployeeResumeHistory();
        history.setEmployee(employee);
        history.setValue(nextResume);
        history.setUpdatedAt(LocalDateTime.now());
        employee.getResumeHistory().add(0, history);
    }

    private String firstNonBlank(String firstValue, String fallback) {
        return firstValue == null || firstValue.isBlank() ? fallback : firstValue;
    }

    private int defaultInt(Integer value) {
        return value == null ? 0 : value;
    }

    private long defaultLong(Long value) {
        return value == null ? 0L : value;
    }
}
