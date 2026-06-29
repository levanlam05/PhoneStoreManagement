package com.web2.backend.dto;

import java.util.List;

public record UserView(
        String id,
        String username,
        String name,
        String email,
        String phone,
        String address,
        String status,
        Integer loyaltyPoints,
        List<String> roles,
        List<String> permissions
) {
}
