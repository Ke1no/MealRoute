package com.laioffer.onlineorder.model;

import com.laioffer.onlineorder.entity.MenuItemEntity;
import java.math.BigDecimal;

public record MenuItemDto(
        Long id,
        String name,
        String description,
        BigDecimal price,
        String imageUrl
) {
    public MenuItemDto(MenuItemEntity item) {
        this(item.id(), item.name(), item.description(), item.price(), item.imageUrl());
    }
}
