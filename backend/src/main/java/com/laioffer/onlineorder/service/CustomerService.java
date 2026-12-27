package com.laioffer.onlineorder.service;

import com.laioffer.onlineorder.entity.CartEntity;
import com.laioffer.onlineorder.entity.CustomerEntity;
import com.laioffer.onlineorder.repository.CartRepository;
import com.laioffer.onlineorder.repository.CustomerRepository;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.UserDetailsManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CustomerService {
    private static final Pattern EMAIL = Pattern.compile("[^@\\s\\p{Cntrl}]+@[^@\\s\\p{Cntrl}.]+(?:\\.[^@\\s\\p{Cntrl}.]+)+");
    private final CartRepository carts;
    private final CustomerRepository customers;
    private final PasswordEncoder passwordEncoder;
    private final UserDetailsManager users;

    public CustomerService(CartRepository carts, CustomerRepository customers, PasswordEncoder passwordEncoder,
                           UserDetailsManager users) {
        this.carts = carts;
        this.customers = customers;
        this.passwordEncoder = passwordEncoder;
        this.users = users;
    }

    // JdbcUserDetailsManager, profile updates and cart creation share the same transaction.
    @Transactional
    public void signUp(String email, String password, String firstName, String lastName) {
        String address = normalizeEmail(email);
        String first = requireName(firstName);
        String last = requireName(lastName);
        if (address.length() > 254 || !EMAIL.matcher(address).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid email address");
        }
        // BCrypt has a 72-byte input limit, which differs from character count for Unicode.
        if (password == null || password.isBlank() || password.length() < 8
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid password length");
        }
        UserDetails user = User.withUsername(address)
                .password(passwordEncoder.encode(password))
                .roles("USER")
                .build();
        try {
            users.createUser(user);
        } catch (DuplicateKeyException duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        customers.updateNameByEmail(address, first, last);
        CustomerEntity customer = customers.findByEmail(address);
        carts.save(new CartEntity(null, customer.id(), BigDecimal.ZERO));
    }

    public CustomerEntity getCustomerByEmail(String email) {
        CustomerEntity customer = customers.findByEmail(normalizeEmail(email));
        if (customer == null || !customer.enabled()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return customer;
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    private static String requireName(String name) {
        if (name == null || name.isBlank() || name.strip().length() > 100 || name.indexOf('\0') >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid name");
        }
        return name.strip();
    }
}
