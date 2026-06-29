package com.web2.backend.dto;

public record ProfileUpdateRequest(
        String name,
        String phone,
        String address
) {
}
