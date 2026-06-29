package com.web2.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.web2.backend.model.PermissionEntity;
import com.web2.backend.model.RoleEntity;
import com.web2.backend.model.UserAccount;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.Date;
import java.util.List;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationHours;
    private final AesEncryptionService aesEncryptionService;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${app.security.jwt-secret}") String jwtSecret,
            @Value("${app.security.jwt-expiration-hours}") long expirationHours,
            AesEncryptionService aesEncryptionService,
            ObjectMapper objectMapper
    ) {
        this.signingKey = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        this.expirationHours = expirationHours;
        this.aesEncryptionService = aesEncryptionService;
        this.objectMapper = objectMapper;
    }

    public String generateToken(UserAccount user) {
        try {
            List<String> roles = user.getRoles().stream()
                    .map(RoleEntity::getCode)
                    .sorted()
                    .toList();
            List<String> permissions = user.getRoles().stream()
                    .flatMap(role -> role.getPermissions().stream())
                    .map(PermissionEntity::getCode)
                    .distinct()
                    .sorted(Comparator.naturalOrder())
                    .toList();
            TokenContext tokenContext = new TokenContext(user.getId(), user.getUsername(), roles, permissions);
            String encryptedContext = aesEncryptionService.encrypt(objectMapper.writeValueAsString(tokenContext));
            Instant now = Instant.now();
            return Jwts.builder()
                    .subject(user.getId())
                    .issuedAt(Date.from(now))
                    .expiration(Date.from(now.plus(expirationHours, ChronoUnit.HOURS)))
                    .claim("ctx", encryptedContext)
                    .signWith(signingKey)
                    .compact();
        } catch (Exception exception) {
            throw new IllegalStateException("Cannot generate JWT", exception);
        }
    }

    public TokenContext parseToken(String token) {
        try {
            String encryptedContext = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload()
                    .get("ctx", String.class);
            return objectMapper.readValue(aesEncryptionService.decrypt(encryptedContext), TokenContext.class);
        } catch (Exception exception) {
            throw new IllegalArgumentException("Invalid token", exception);
        }
    }
}
