package com.web2.backend.controller;

import com.web2.backend.dto.AdminUserRequest;
import com.web2.backend.dto.BootstrapResponse;
import com.web2.backend.dto.ReportsResponse;
import com.web2.backend.dto.UserView;
import com.web2.backend.model.Employee;
import com.web2.backend.model.OrderEntity;
import com.web2.backend.model.Product;
import com.web2.backend.security.Permissions;
import com.web2.backend.service.AdminPortalService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminPortalService adminPortalService;

    public AdminController(AdminPortalService adminPortalService) {
        this.adminPortalService = adminPortalService;
    }

    @GetMapping("/bootstrap")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SALES','INVENTORY')")
    public BootstrapResponse bootstrap(Authentication authentication) {
        return adminPortalService.getBootstrap((String) authentication.getPrincipal());
    }

    @GetMapping("/reports")
    @PreAuthorize("hasAnyAuthority('REPORT_SALES_VIEW','REPORT_FINANCE_VIEW','INVENTORY_VIEW') or hasRole('ADMIN')")
    public ReportsResponse reports(Authentication authentication) {
        return adminPortalService.buildReports((String) authentication.getPrincipal());
    }

    @GetMapping("/employees")
    @PreAuthorize("hasAuthority('STAFF_VIEW') or hasRole('ADMIN')")
    public List<Employee> employees() {
        return adminPortalService.getEmployees();
    }

    @PostMapping("/employees")
    @PreAuthorize("hasAuthority('STAFF_CREATE') or hasRole('ADMIN')")
    public Employee createEmployee(@RequestBody Employee employee) {
        return adminPortalService.createEmployee(employee);
    }

    @PutMapping("/employees/{id}")
    @PreAuthorize("hasAuthority('STAFF_UPDATE') or hasRole('ADMIN')")
    public Employee updateEmployee(@PathVariable String id, @RequestBody Employee employee) {
        return adminPortalService.updateEmployee(id, employee);
    }

    @DeleteMapping("/employees/{id}")
    @PreAuthorize("hasAuthority('STAFF_DELETE') or hasRole('ADMIN')")
    public void deleteEmployee(@PathVariable String id) {
        adminPortalService.deleteEmployee(id);
    }

    @GetMapping("/products")
    @PreAuthorize("hasAuthority('PRODUCT_VIEW') or hasRole('ADMIN')")
    public List<Product> products() {
        return adminPortalService.getProducts();
    }

    @PostMapping("/products")
    @PreAuthorize("hasAuthority('PRODUCT_CREATE') or hasRole('ADMIN')")
    public Product createProduct(@RequestBody Product product) {
        return adminPortalService.createProduct(product);
    }

    @PutMapping("/products/{id}")
    @PreAuthorize("hasAuthority('PRODUCT_UPDATE') or hasRole('ADMIN')")
    public Product updateProduct(@PathVariable String id, @RequestBody Product product) {
        return adminPortalService.updateProduct(id, product);
    }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasAuthority('PRODUCT_DELETE') or hasRole('ADMIN')")
    public void deleteProduct(@PathVariable String id) {
        adminPortalService.deleteProduct(id);
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyAuthority('USER_CREATE','USER_UPDATE','USER_DELETE') or hasRole('ADMIN')")
    public List<UserView> users() {
        return adminPortalService.getUsers();
    }

    @PostMapping("/users")
    @PreAuthorize("hasAuthority('USER_CREATE') or hasRole('ADMIN')")
    public UserView createUser(@RequestBody AdminUserRequest request) {
        return adminPortalService.createUser(request);
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasAuthority('USER_UPDATE') or hasRole('ADMIN')")
    public UserView updateUser(@PathVariable String id, @RequestBody AdminUserRequest request) {
        return adminPortalService.updateUser(id, request);
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasAuthority('USER_DELETE') or hasRole('ADMIN')")
    public void deleteUser(@PathVariable String id) {
        adminPortalService.deleteUser(id);
    }

    @GetMapping("/customers")
    @PreAuthorize("hasAuthority('CUSTOMER_VIEW') or hasRole('ADMIN')")
    public List<UserView> customers() {
        return adminPortalService.getCustomers();
    }

    @PostMapping("/customers")
    @PreAuthorize("hasAuthority('CUSTOMER_CREATE') or hasRole('ADMIN')")
    public UserView createCustomer(@RequestBody AdminUserRequest request) {
        return adminPortalService.createCustomer(request);
    }

    @PutMapping("/customers/{id}")
    @PreAuthorize("hasAuthority('CUSTOMER_UPDATE') or hasRole('ADMIN')")
    public UserView updateCustomer(@PathVariable String id, @RequestBody AdminUserRequest request) {
        return adminPortalService.updateCustomer(id, request);
    }

    @DeleteMapping("/customers/{id}")
    @PreAuthorize("hasAuthority('CUSTOMER_DELETE') or hasRole('ADMIN')")
    public void deleteCustomer(@PathVariable String id) {
        adminPortalService.deleteUser(id);
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAuthority('ORDER_VIEW') or hasRole('ADMIN')")
    public List<OrderEntity> orders() {
        return adminPortalService.getOrders();
    }

    @PutMapping("/orders/{id}")
    @PreAuthorize("hasAnyAuthority('ORDER_UPDATE','ORDER_APPROVE') or hasRole('ADMIN')")
    public OrderEntity updateOrder(@PathVariable Long id, @RequestBody OrderEntity order) {
        return adminPortalService.updateOrder(id, order);
    }

    @DeleteMapping("/orders/{id}")
    @PreAuthorize("hasAuthority('ORDER_DELETE') or hasRole('ADMIN')")
    public void deleteOrder(@PathVariable Long id) {
        adminPortalService.deleteOrder(id);
    }
}
