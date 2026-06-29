package com.web2.backend.dto;

public record RegisterRequest(
        String name,
        String contact,
        String password
) {
}
