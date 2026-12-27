package com.laioffer.onlineorder.model;

import com.laioffer.onlineorder.entity.RestaurantEntity;
import java.util.List;

public record RestaurantDto(
        Long id,
        String name,
        String address,
        String phone,
        String imageUrl,
        List<MenuItemDto> menuItems
) {
    public RestaurantDto(RestaurantEntity restaurant, List<MenuItemDto> items) {
        this(restaurant.id(), restaurant.name(), restaurant.address(), restaurant.phone(),
                restaurant.imageUrl(), List.copyOf(items));
    }
}
