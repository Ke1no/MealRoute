package com.laioffer.onlineorder.model;

import com.laioffer.onlineorder.entity.MenuItemEntity;
import com.laioffer.onlineorder.entity.OrderItemEntity;
import java.math.BigDecimal;

public record OrderItemDto(
        Long orderItemId,
        Long menuItemId,
        Long restaurantId,
        BigDecimal price,
        Integer quantity,
        String menuItemName,
        String menuItemDescription,
        String menuItemImageUrl
) {
    public OrderItemDto(OrderItemEntity line, MenuItemEntity item) {
        this(line.id(), line.menuItemId(), item.restaurantId(), line.price(), line.quantity(),
                item.name(), item.description(), item.imageUrl());
    }
}
