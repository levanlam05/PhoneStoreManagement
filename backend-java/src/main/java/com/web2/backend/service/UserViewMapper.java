package com.web2.backend.service;

import com.web2.backend.dto.UserView;
import com.web2.backend.model.PermissionEntity;
import com.web2.backend.model.RoleEntity;
import com.web2.backend.model.UserAccount;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

@Component
public class UserViewMapper {

    public UserView toView(UserAccount user) {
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
        return new UserView(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getStatus(),
                user.getLoyaltyPoints(),
                roles,
                permissions
        );
    }
}
