package com.web2.backend.controller;

import com.web2.backend.dto.ChangePasswordRequest;
import com.web2.backend.dto.CreateOrderRequest;
import com.web2.backend.dto.ProfileUpdateRequest;
import com.web2.backend.dto.UserView;
import com.web2.backend.model.OrderEntity;
import com.web2.backend.service.CustomerPortalService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    private final CustomerPortalService customerPortalService;

    public CustomerController(CustomerPortalService customerPortalService) {
        this.customerPortalService = customerPortalService;
    }

    @GetMapping("/profile")
    @PreAuthorize("hasAuthority('PROFILE_VIEW') or hasRole('ADMIN')")
    public UserView profile(Authentication authentication) {
        return customerPortalService.getProfile((String) authentication.getPrincipal());
    }

    @PutMapping("/profile")
    @PreAuthorize("hasAuthority('PROFILE_UPDATE') or hasRole('ADMIN')")
    public UserView updateProfile(Authentication authentication, @RequestBody ProfileUpdateRequest request) {
        return customerPortalService.updateProfile((String) authentication.getPrincipal(), request);
    }

    @PutMapping("/password")
    @PreAuthorize("hasAuthority('PROFILE_UPDATE') or hasRole('ADMIN')")
    public void changePassword(Authentication authentication, @RequestBody ChangePasswordRequest request) {
        customerPortalService.changePassword((String) authentication.getPrincipal(), request);
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAuthority('MY_ORDER_VIEW') or hasRole('ADMIN')")
    public List<OrderEntity> orders(Authentication authentication) {
        return customerPortalService.getOwnOrders((String) authentication.getPrincipal());
    }

    @PostMapping("/orders")
    @PreAuthorize("hasAuthority('MY_ORDER_CREATE') or hasRole('ADMIN')")
    public OrderEntity createOrder(Authentication authentication, @RequestBody CreateOrderRequest request) {
        return customerPortalService.createOrder((String) authentication.getPrincipal(), request);
    }

    @PutMapping("/orders/{id}/cancel")
    @PreAuthorize("hasAuthority('MY_ORDER_CANCEL') or hasRole('ADMIN')")
    public OrderEntity cancelOrder(Authentication authentication, @PathVariable Long id) {
        return customerPortalService.cancelOwnOrder((String) authentication.getPrincipal(), id);
    }
}
