package com.web2.backend.dto;

import java.util.List;

public record AuthResponse(
        String token,
        UserView user,
        List<String> roles,
        List<String> permissions
) {
}
