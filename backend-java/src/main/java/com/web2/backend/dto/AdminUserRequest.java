package com.web2.backend.dto;

import java.util.List;

public record AdminUserRequest(
        String username,
        String password,
        String name,
        String email,
        String phone,
        String address,
        String status,
        Integer loyaltyPoints,
        List<String> roles
) {
}
