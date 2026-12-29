package com.laioffer.onlineorder;

import com.laioffer.onlineorder.entity.CartEntity;
import com.laioffer.onlineorder.entity.MenuItemEntity;
import com.laioffer.onlineorder.entity.OrderItemEntity;
import com.laioffer.onlineorder.model.CheckoutBody;
import com.laioffer.onlineorder.repository.CartRepository;
import com.laioffer.onlineorder.repository.MenuItemRepository;
import com.laioffer.onlineorder.repository.OrderItemRepository;
import com.laioffer.onlineorder.service.CartService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTests {
    private static final long CUSTOMER = 42L;
    private static final long CART = 13L;
    private static final BigDecimal PRICE = new BigDecimal("5.10");
    private final MenuItemEntity soup = new MenuItemEntity(7L, 3L, "Soup", "Hot", PRICE, "soup.jpg");

    @Mock CartRepository carts;
    @Mock MenuItemRepository menus;
    @Mock OrderItemRepository orders;
    private CartService service;

    @BeforeEach
    void setUp() {
        service = new CartService(carts, menus, orders);
    }

    private void lockCart(String total) {
        when(carts.lockByCustomerId(CUSTOMER)).thenReturn(new CartEntity(CART, CUSTOMER, new BigDecimal(total)));
    }

    private void verifyTotal(String amount) {
        verify(carts).updateTotalPrice(eq(CART), argThat(t -> new BigDecimal(amount).compareTo(t) == 0));
    }

    @Test
    void firstAdditionInsertsAnOrderLineAtTheMenuPrice() {
        lockCart("0.00");
        when(menus.findById(7L)).thenReturn(Optional.of(soup));

        service.addMenuItemToCart(CUSTOMER, 7L);

        verify(orders).save(new OrderItemEntity(null, 7L, CART, PRICE, 1));
        verifyTotal("5.10");
    }

    @Test
    void repeatedAdditionKeepsTheLineIdAndOriginalUnitPrice() {
        lockCart("8.27");
        var repriced = new MenuItemEntity(7L, 3L, "Soup", "Hot", new BigDecimal("7.15"), "soup.jpg");
        when(menus.findById(7L)).thenReturn(Optional.of(repriced));
        when(orders.findByCartIdAndMenuItemId(CART, 7L))
                .thenReturn(new OrderItemEntity(31L, 7L, CART, PRICE, 1));

        service.addMenuItemToCart(CUSTOMER, 7L);

        verify(orders).save(new OrderItemEntity(31L, 7L, CART, PRICE, 2));
        verifyTotal("13.37");
    }

    @Test
    void unknownItemLeavesBothTheTotalAndOrderLinesIntact() {
        lockCart("13.37");
        when(menus.findById(7L)).thenReturn(Optional.empty());
        var error = assertThrows(ResponseStatusException.class, () -> service.addMenuItemToCart(CUSTOMER, 7L));

        assertEquals(404, error.getStatusCode().value());
        verify(orders, never()).save(any());
        verify(carts, never()).updateTotalPrice(any(), any());
    }

    @Test
    void joinsByMenuIdWhenBatchLookupReturnsRowsInADifferentOrder() {
        when(carts.getByCustomerId(CUSTOMER)).thenReturn(new CartEntity(CART, CUSTOMER, new BigDecimal("11.20")));
        when(orders.getAllByCartId(CART)).thenReturn(List.of(
                new OrderItemEntity(31L, 7L, CART, PRICE, 2),
                new OrderItemEntity(32L, 8L, CART, BigDecimal.ONE, 1)));
        var tea = new MenuItemEntity(8L, 3L, "Tea", "Green", BigDecimal.ONE, "tea.jpg");
        when(menus.findAllById(Set.of(7L, 8L))).thenReturn(List.of(tea, soup));

        var result = service.getCart(CUSTOMER);

        assertEquals(CART, result.id());
        assertEquals(new BigDecimal("11.20"), result.totalPrice());
        assertEquals(2, result.orderItems().size());
        var row = result.orderItems().stream().filter(item -> item.menuItemId() == 7L).findFirst().orElseThrow();
        assertEquals("Soup", row.menuItemName());
        assertEquals(2, row.quantity());
        assertEquals(PRICE, row.price());
        verify(menus).findAllById(Set.of(7L, 8L));
    }

    @Test
    void removalSubtractsTheWholeLineIncludingMultipleUnits() {
        lockCart("13.37");
        when(orders.findByCartIdAndMenuItemId(CART, 7L))
                .thenReturn(new OrderItemEntity(31L, 7L, CART, PRICE, 2));

        service.removeMenuItemFromCart(CUSTOMER, 7L);

        verify(orders).deleteById(31L);
        verifyTotal("3.17");
    }

    @Test
    void checkoutClearsOnlyTheAuthenticatedCustomersCart() {
        lockCart("5.10");
        when(orders.getAllByCartId(CART)).thenReturn(List.of(new OrderItemEntity(31L, 7L, CART, PRICE, 1)));

        service.clearCart(CUSTOMER, new CheckoutBody(new BigDecimal("5.1"), Map.of(31L, 1)));

        verify(orders).deleteByCartId(CART);
        verifyTotal("0.00");
    }

    @Test
    void checkoutRejectsChangesEvenWhenTheTotalIsUnchanged() {
        lockCart("5.10");
        when(orders.getAllByCartId(CART)).thenReturn(List.of(new OrderItemEntity(31L, 7L, CART, PRICE, 1)));
        for (var expected : List.of(
                new CheckoutBody(PRICE, Map.of(31L, 2)),
                new CheckoutBody(PRICE, Map.of(32L, 1)),
                new CheckoutBody(PRICE, Map.of(31L, 1, 32L, 1)),
                new CheckoutBody(BigDecimal.ONE, Map.of(31L, 1)))) {
            var error = assertThrows(ResponseStatusException.class, () -> service.clearCart(CUSTOMER, expected));
            assertEquals(409, error.getStatusCode().value());
        }
        verify(orders, never()).deleteByCartId(any());
        verify(carts, never()).updateTotalPrice(any(), any());
    }

    @Test
    void emptyCheckoutCannotGenerateASecondConfirmation() {
        lockCart("0.00");
        when(orders.getAllByCartId(CART)).thenReturn(List.of());
        var error = assertThrows(ResponseStatusException.class, () -> service.clearCart(CUSTOMER, null));
        assertEquals(409, error.getStatusCode().value());
        verify(orders, never()).deleteByCartId(any());
    }

    @Configuration(proxyBeanMethods = false)
    @EnableCaching
    static class CacheConfig {}

    @Test
    void writesEvictOnlyTheChangedCustomersCachedCart() {
        try (var context = new AnnotationConfigApplicationContext()) {
            context.register(CacheConfig.class, CartService.class);
            context.registerBean(CaffeineCacheManager.class, () -> new CaffeineCacheManager("cart"));
            context.registerBean(CartRepository.class, () -> carts);
            context.registerBean(MenuItemRepository.class, () -> menus);
            context.registerBean(OrderItemRepository.class, () -> orders);
            context.refresh();
            var cached = context.getBean(CartService.class);
            var empty = new CartEntity(CART, CUSTOMER, BigDecimal.ZERO);
            var full = new CartEntity(CART, CUSTOMER, PRICE);
            var line = new OrderItemEntity(31L, 7L, CART, PRICE, 1);
            when(carts.getByCustomerId(56L)).thenReturn(new CartEntity(29L, 56L, BigDecimal.ZERO));
            when(carts.getByCustomerId(CUSTOMER)).thenReturn(empty).thenReturn(full).thenReturn(empty);
            when(carts.lockByCustomerId(CUSTOMER)).thenReturn(empty).thenReturn(full).thenReturn(empty).thenReturn(full);
            when(menus.findById(7L)).thenReturn(Optional.of(soup));
            when(orders.findByCartIdAndMenuItemId(CART, 7L)).thenReturn(null).thenReturn(line).thenReturn(null);
            when(orders.getAllByCartId(29L)).thenReturn(List.of());
            when(orders.getAllByCartId(CART)).thenReturn(List.of()).thenReturn(List.of(line))
                    .thenReturn(List.of()).thenReturn(List.of(line)).thenReturn(List.of());
            when(menus.findAllById(Set.of(7L))).thenReturn(List.of(soup));

            assertEquals(29L, cached.getCart(56L).id());
            assertEquals(CART, cached.getCart(CUSTOMER).id());
            assertEquals(List.of(), cached.getCart(CUSTOMER).orderItems());
            verify(carts).getByCustomerId(CUSTOMER);

            cached.addMenuItemToCart(CUSTOMER, 7L);
            assertEquals(PRICE, cached.getCart(CUSTOMER).totalPrice());
            cached.removeMenuItemFromCart(CUSTOMER, 7L);
            assertEquals(List.of(), cached.getCart(CUSTOMER).orderItems());
            cached.addMenuItemToCart(CUSTOMER, 7L);
            cached.clearCart(CUSTOMER, null);
            assertEquals(BigDecimal.ZERO, cached.getCart(CUSTOMER).totalPrice());
            verify(carts, times(4)).getByCustomerId(CUSTOMER);
            assertEquals(29L, cached.getCart(56L).id());
            verify(carts).getByCustomerId(56L);
        }
    }
}
