package com.laioffer.onlineorder.service;

import com.laioffer.onlineorder.entity.MenuItemEntity;
import com.laioffer.onlineorder.model.MenuItemDto;
import com.laioffer.onlineorder.repository.MenuItemRepository;
import com.laioffer.onlineorder.repository.RestaurantRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MenuItemService {
    private final MenuItemRepository menuItems;
    private final RestaurantRepository restaurants;

    public MenuItemService(MenuItemRepository menuItems, RestaurantRepository restaurants) {
        this.menuItems = menuItems;
        this.restaurants = restaurants;
    }

    @Cacheable(cacheNames = "menus", sync = true)
    @Transactional(readOnly = true)
    public List<MenuItemDto> getMenuItemsByRestaurantId(long restaurantId) {
        if (!restaurants.existsById(restaurantId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Restaurant not found");
        }
        return menuItems.getByRestaurantId(restaurantId).stream()
                .sorted(Comparator.comparing(MenuItemEntity::id))
                .map(MenuItemDto::new)
                .toList();
    }
}
