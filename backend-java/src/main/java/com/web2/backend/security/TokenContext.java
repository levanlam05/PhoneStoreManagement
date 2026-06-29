package com.web2.backend.security;

import java.util.List;

public record TokenContext(
        String userId,
        String username,
        List<String> roles,
        List<String> permissions
) {
}
