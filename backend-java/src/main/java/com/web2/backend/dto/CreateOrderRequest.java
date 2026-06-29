package com.web2.backend.dto;

import java.util.List;

public record CreateOrderRequest(
        String notes,
        List<OrderItemInput> items
) {
    public record OrderItemInput(
            String productId,
            String productName,
            Integer quantity,
            Long price
    ) {
    }
}
