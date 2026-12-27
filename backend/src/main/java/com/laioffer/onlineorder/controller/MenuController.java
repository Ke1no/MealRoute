package com.laioffer.onlineorder.controller;

import com.laioffer.onlineorder.model.MenuItemDto;
import com.laioffer.onlineorder.model.RestaurantDto;
import com.laioffer.onlineorder.service.MenuItemService;
import com.laioffer.onlineorder.service.RestaurantService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"", "/api"})
public class MenuController {
    private final RestaurantService restaurants;
    private final MenuItemService menus;

    public MenuController(RestaurantService restaurants, MenuItemService menus) {
        this.restaurants = restaurants;
        this.menus = menus;
    }

    @GetMapping("/restaurants/menu")
    public List<RestaurantDto> getMenuForAllRestaurants() {
        return restaurants.getRestaurants();
    }

    @GetMapping("/restaurant/{restaurantId}/menu")
    public List<MenuItemDto> getMenuByRestaurant(@PathVariable("restaurantId") long id) {
        return menus.getMenuItemsByRestaurantId(id);
    }
}
