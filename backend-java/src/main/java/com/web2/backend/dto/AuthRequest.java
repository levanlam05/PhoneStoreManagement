package com.web2.backend.dto;

public record AuthRequest(
        String identifier,
        String password
) {
}
