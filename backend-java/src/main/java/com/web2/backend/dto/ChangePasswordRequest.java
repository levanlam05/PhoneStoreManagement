package com.web2.backend.dto;

public record ChangePasswordRequest(
        String currentPassword,
        String newPassword
) {
}
