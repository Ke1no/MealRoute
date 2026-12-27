package com.laioffer.onlineorder.service;

import com.laioffer.onlineorder.entity.MenuItemEntity;
import com.laioffer.onlineorder.entity.RestaurantEntity;
import com.laioffer.onlineorder.model.MenuItemDto;
import com.laioffer.onlineorder.model.RestaurantDto;
import com.laioffer.onlineorder.repository.MenuItemRepository;
import com.laioffer.onlineorder.repository.RestaurantRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RestaurantService {
    private final RestaurantRepository restaurants;
    private final MenuItemRepository menuItems;

    public RestaurantService(RestaurantRepository restaurants, MenuItemRepository menuItems) {
        this.restaurants = restaurants;
        this.menuItems = menuItems;
    }

    @Cacheable(cacheNames = "restaurants", sync = true)
    @Transactional(readOnly = true)
    public List<RestaurantDto> getRestaurants() {
        // Two queries for the entire catalog, independent of the number of restaurants.
        List<RestaurantEntity> allRestaurants = restaurants.findAll();
        Map<Long, List<MenuItemDto>> grouped = menuItems.findAll().stream()
                .sorted(Comparator.comparing(MenuItemEntity::id))
                .collect(Collectors.groupingBy(MenuItemEntity::restaurantId,
                        Collectors.mapping(MenuItemDto::new, Collectors.toList())));

        return allRestaurants.stream()
                .sorted(Comparator.comparing(RestaurantEntity::id))
                .map(restaurant -> new RestaurantDto(restaurant, grouped.getOrDefault(restaurant.id(), List.of())))
                .toList();
    }
}
