package com.laioffer.onlineorder.controller;

import com.laioffer.onlineorder.model.AddToCartBody;
import com.laioffer.onlineorder.model.CartDto;
import com.laioffer.onlineorder.model.CheckoutBody;
import com.laioffer.onlineorder.service.CartService;
import com.laioffer.onlineorder.service.CustomerService;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping({"", "/api"})
public class CartController {
    private final CartService carts;
    private final CustomerService customers;

    public CartController(CartService carts, CustomerService customers) {
        this.carts = carts;
        this.customers = customers;
    }

    @GetMapping(value = "/cart", produces = MediaType.APPLICATION_JSON_VALUE)
    public CartDto getCart(Principal user) {
        return carts.getCart(customerId(user));
    }

    @PostMapping("/cart")
    public void addToCart(Principal user, @RequestBody AddToCartBody body) {
        carts.addMenuItemToCart(customerId(user), requireMenuId(body.menuId()));
    }

    @DeleteMapping("/cart/{menuItemId}")
    public void removeFromCart(Principal user, @PathVariable("menuItemId") long menuItemId) {
        carts.removeMenuItemFromCart(customerId(user), requireMenuId(menuItemId));
    }

    @PostMapping("/cart/checkout")
    public void checkout(Principal user, @RequestBody(required = false) CheckoutBody expected) {
        carts.clearCart(customerId(user), expected);
    }

    private long customerId(Principal user) {
        return customers.getCustomerByEmail(user.getName()).id();
    }

    private static long requireMenuId(Long id) {
        if (id == null || id <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected a positive menu_id");
        }
        return id;
    }
}
