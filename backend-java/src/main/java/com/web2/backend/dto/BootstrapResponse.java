package com.web2.backend.dto;

import java.util.List;

public record BootstrapResponse(
        List<?> employees,
        List<?> products,
        List<UserView> users,
        List<UserView> customers,
        List<?> orders,
        ReportsResponse reports,
        UserView currentUser
) {
}
