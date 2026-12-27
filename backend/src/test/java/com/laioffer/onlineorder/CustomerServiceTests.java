package com.laioffer.onlineorder;

import com.laioffer.onlineorder.entity.CartEntity;
import com.laioffer.onlineorder.entity.CustomerEntity;
import com.laioffer.onlineorder.repository.CartRepository;
import com.laioffer.onlineorder.repository.CustomerRepository;
import com.laioffer.onlineorder.service.CustomerService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.UserDetailsManager;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomerServiceTests {
    private static final String EMAIL = "alex@example.com";
    private static final String PASSWORD = "test password";

    @Mock CartRepository carts;
    @Mock CustomerRepository customers;
    @Mock PasswordEncoder encoder;
    @Mock UserDetailsManager users;
    @InjectMocks CustomerService service;

    @Test
    void signupEncodesThePasswordAndLinksANewCartToTheNormalizedAccount() {
        when(encoder.encode(PASSWORD)).thenReturn("encoded");
        when(customers.findByEmail(EMAIL)).thenReturn(new CustomerEntity(42L, EMAIL, "encoded", true, "Alex", "Lee"));

        service.signUp(" Alex@EXAMPLE.COM ", PASSWORD, " Alex ", "Lee");

        var created = ArgumentCaptor.forClass(UserDetails.class);
        verify(users).createUser(created.capture());
        assertEquals(EMAIL, created.getValue().getUsername());
        assertEquals("encoded", created.getValue().getPassword());
        assertEquals("ROLE_USER", created.getValue().getAuthorities().iterator().next().getAuthority());
        verify(customers).updateNameByEmail(EMAIL, "Alex", "Lee");
        verify(carts).save(new CartEntity(null, 42L, BigDecimal.ZERO));
    }

    @Test
    void duplicateSignupCannotChangeTheOriginalProfileOrCreateAnotherCart() {
        when(encoder.encode(PASSWORD)).thenReturn("encoded");
        doThrow(new DuplicateKeyException("duplicate")).when(users).createUser(any());
        var error = assertThrows(ResponseStatusException.class,
                () -> service.signUp(EMAIL, PASSWORD, "Alex", "Lee"));
        assertEquals(409, error.getStatusCode().value());
        verifyNoInteractions(carts, customers);
    }

    @Test
    void rejectsPasswordsExceedingTheBcryptLimitInBytesBeforeAnyWrite() {
        var error = assertThrows(ResponseStatusException.class,
                () -> service.signUp(EMAIL, "é".repeat(37), "Alex", "Lee"));
        assertEquals(400, error.getStatusCode().value());
        verifyNoInteractions(encoder, users, carts, customers);
    }

    @Test
    void aDisabledAccountCannotUseAnExistingSession() {
        when(customers.findByEmail(EMAIL)).thenReturn(new CustomerEntity(42L, EMAIL, "encoded", false, "Alex", "Lee"));
        var error = assertThrows(ResponseStatusException.class, () -> service.getCustomerByEmail(EMAIL));
        assertEquals(401, error.getStatusCode().value());
    }
}
