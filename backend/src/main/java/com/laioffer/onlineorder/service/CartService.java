package com.laioffer.onlineorder.service;

import com.laioffer.onlineorder.entity.CartEntity;
import com.laioffer.onlineorder.entity.MenuItemEntity;
import com.laioffer.onlineorder.entity.OrderItemEntity;
import com.laioffer.onlineorder.model.CartDto;
import com.laioffer.onlineorder.model.CheckoutBody;
import com.laioffer.onlineorder.model.OrderItemDto;
import com.laioffer.onlineorder.repository.CartRepository;
import com.laioffer.onlineorder.repository.MenuItemRepository;
import com.laioffer.onlineorder.repository.OrderItemRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CartService {
    private final CartRepository carts;
    private final MenuItemRepository menuItems;
    private final OrderItemRepository orderItems;

    public CartService(CartRepository carts, MenuItemRepository menuItems, OrderItemRepository orderItems) {
        this.carts = carts;
        this.menuItems = menuItems;
        this.orderItems = orderItems;
    }

    // Read the total, lines and menu details from one snapshot, even during checkout.
    @Cacheable(cacheNames = "cart", key = "#p0", sync = true)
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public CartDto getCart(long customerId) {
        CartEntity cart = requireCart(carts.getByCustomerId(customerId));
        List<OrderItemEntity> lines = orderItems.getAllByCartId(cart.id());
        if (lines.isEmpty()) {
            return new CartDto(cart.id(), cart.totalPrice(), List.of());
        }

        Set<Long> ids = lines.stream().map(OrderItemEntity::menuItemId).collect(Collectors.toSet());
        Map<Long, MenuItemEntity> items = menuItems.findAllById(ids).stream()
                .collect(Collectors.toMap(MenuItemEntity::id, Function.identity()));
        List<OrderItemDto> details = lines.stream()
                .map(line -> new OrderItemDto(line, items.get(line.menuItemId())))
                .toList();
        return new CartDto(cart.id(), cart.totalPrice(), details);
    }

    // All writers take the same per-customer row lock before reading or changing any lines.
    @CacheEvict(cacheNames = "cart", key = "#p0")
    @Transactional
    public void addMenuItemToCart(long customerId, long menuItemId) {
        CartEntity cart = requireCart(carts.lockByCustomerId(customerId));
        MenuItemEntity menuItem = menuItems.findById(menuItemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
        OrderItemEntity existing = orderItems.findByCartIdAndMenuItemId(cart.id(), menuItemId);
        // Keep the original unit price for an existing line if the restaurant updates its menu.
        BigDecimal unitPrice = existing == null ? menuItem.price() : existing.price();
        OrderItemEntity updated = new OrderItemEntity(
                existing == null ? null : existing.id(),
                menuItemId,
                cart.id(),
                unitPrice,
                existing == null ? 1 : Math.incrementExact(existing.quantity()));
        orderItems.save(updated);
        carts.updateTotalPrice(cart.id(), cart.totalPrice().add(unitPrice));
    }

    @CacheEvict(cacheNames = "cart", key = "#p0")
    @Transactional
    public void removeMenuItemFromCart(long customerId, long menuItemId) {
        CartEntity cart = requireCart(carts.lockByCustomerId(customerId));
        OrderItemEntity line = orderItems.findByCartIdAndMenuItemId(cart.id(), menuItemId);
        if (line == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart item not found");
        }
        BigDecimal subtotal = line.price().multiply(BigDecimal.valueOf(line.quantity()));
        orderItems.deleteById(line.id());
        carts.updateTotalPrice(cart.id(), cart.totalPrice().subtract(subtotal));
    }

    @CacheEvict(cacheNames = "cart", key = "#p0")
    @Transactional
    public void clearCart(long customerId, CheckoutBody expected) {
        CartEntity cart = requireCart(carts.lockByCustomerId(customerId));
        // Compare under the same lock as add/remove. A second tab can change the cart at any time.
        List<OrderItemEntity> lines = orderItems.getAllByCartId(cart.id());
        if (lines.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cart is empty");
        }
        // Bodyless requests remain supported for the course API. The UI always sends its snapshot.
        if (expected != null) {
            Map<Long, Integer> quantities = expected.quantities();
            if (expected.totalPrice() == null || quantities == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected total_price and quantities");
            }
            if (cart.totalPrice().compareTo(expected.totalPrice()) != 0 || quantities.size() != lines.size()
                    || lines.stream().anyMatch(line -> !line.quantity().equals(quantities.get(line.id())))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Cart has changed");
            }
        }
        orderItems.deleteByCartId(cart.id());
        carts.updateTotalPrice(cart.id(), BigDecimal.ZERO);
    }

    private static CartEntity requireCart(CartEntity cart) {
        if (cart == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart not found");
        }
        return cart;
    }
}
