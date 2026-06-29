package com.web2.backend.dto;

import java.util.List;

public record ReportsResponse(
        List<RevenuePoint> revenue,
        List<InventoryPoint> inventory,
        UserStats users
) {
    public record RevenuePoint(String date, Long amount) {
    }

    public record InventoryPoint(String brand, Integer stock, Long value) {
    }

    public record UserStats(long total, long active, long pending, long staff) {
    }
}
