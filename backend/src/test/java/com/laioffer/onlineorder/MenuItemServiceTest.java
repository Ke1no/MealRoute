package com.laioffer.onlineorder;

import com.laioffer.onlineorder.entity.MenuItemEntity;
import com.laioffer.onlineorder.entity.RestaurantEntity;
import com.laioffer.onlineorder.repository.MenuItemRepository;
import com.laioffer.onlineorder.repository.RestaurantRepository;
import com.laioffer.onlineorder.service.MenuItemService;
import com.laioffer.onlineorder.service.RestaurantService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class MenuItemServiceTest {
    @Configuration(proxyBeanMethods = false)
    @EnableCaching
    static class CacheConfig {}

    private final RestaurantRepository restaurants = mock(RestaurantRepository.class);
    private final MenuItemRepository items = mock(MenuItemRepository.class);
    private final AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext();
    private final MenuItemEntity soup = new MenuItemEntity(7L, 3L, "Soup", "Hot", BigDecimal.TEN, "soup.jpg");
    private MenuItemService menus;

    @BeforeEach
    void activateServiceCacheProxies() {
        context.register(CacheConfig.class, MenuItemService.class, RestaurantService.class);
        context.registerBean(CaffeineCacheManager.class, () -> new CaffeineCacheManager("menus", "restaurants"));
        context.registerBean(MenuItemRepository.class, () -> items);
        context.registerBean(RestaurantRepository.class, () -> restaurants);
        context.refresh();
        menus = context.getBean(MenuItemService.class);
    }

    @AfterEach
    void closeContext() {
        context.close();
    }

    @Test
    void cacheKeysIsolateRestaurantsAndAvoidDuplicateReads() {
        when(restaurants.existsById(3L)).thenReturn(true);
        when(restaurants.existsById(4L)).thenReturn(true);
        when(items.getByRestaurantId(3L)).thenReturn(List.of(soup));
        when(items.getByRestaurantId(4L)).thenReturn(List.of());

        assertEquals("Soup", menus.getMenuItemsByRestaurantId(3L).getFirst().name());
        assertEquals(List.of(), menus.getMenuItemsByRestaurantId(4L));
        assertEquals(7L, menus.getMenuItemsByRestaurantId(3L).getFirst().id());

        verify(items).getByRestaurantId(3L);
        verify(items).getByRestaurantId(4L);
    }

    @Test
    void unknownRestaurantIsNotFound() {
        var error = assertThrows(ResponseStatusException.class, () -> menus.getMenuItemsByRestaurantId(999L));
        assertEquals(404, error.getStatusCode().value());
        verifyNoInteractions(items);
    }

    @Test
    void restaurantListIncludesEmptyMenusAndUsesOneBatchReadUntilEviction() {
        var service = context.getBean(RestaurantService.class);
        when(restaurants.findAll()).thenReturn(List.of(
                new RestaurantEntity(3L, "Diner", "Address", "555", "diner.jpg"),
                new RestaurantEntity(4L, "Cafe", "Address", "556", "cafe.jpg")));
        when(items.findAll()).thenReturn(List.of(soup));

        var rows = service.getRestaurants();
        assertEquals(2, rows.size());
        var diner = rows.stream().filter(row -> row.id() == 3L).findFirst().orElseThrow();
        var cafe = rows.stream().filter(row -> row.id() == 4L).findFirst().orElseThrow();
        assertEquals("Soup", diner.menuItems().getFirst().name());
        assertEquals(List.of(), cafe.menuItems());
        assertEquals(rows, service.getRestaurants());
        verify(restaurants).findAll();
        verify(items).findAll();

        context.getBean(CaffeineCacheManager.class).getCache("restaurants").clear();
        when(restaurants.findAll()).thenReturn(List.of());
        assertEquals(List.of(), service.getRestaurants());
    }
}
