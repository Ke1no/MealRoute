package com.laioffer.onlineorder;

import jakarta.servlet.DispatcherType;
import javax.sql.DataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.JdbcUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration
public class AppConfig {
    @Bean
    JdbcUserDetailsManager users(DataSource source) {
        JdbcUserDetailsManager users = new JdbcUserDetailsManager(source);
        users.setCreateUserSql("""
                INSERT INTO customers (email, password, enabled, first_name, last_name)
                VALUES (?, ?, ?, '', '')
                """);
        users.setCreateAuthoritySql("INSERT INTO authorities (email, authority) VALUES (?, ?)");
        users.setUsersByUsernameQuery(
                "SELECT email, password, enabled FROM customers WHERE email = lower(trim(?))");
        users.setAuthoritiesByUsernameQuery("SELECT email, authority FROM authorities WHERE email = ?");
        return users;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    // The packaged SPA uses /api. Vite and direct course clients use the same endpoints without it.
    @Bean
    @Order(1)
    SecurityFilterChain packagedApi(HttpSecurity http) throws Exception {
        return configure(http.securityMatcher("/api/**"), "/api");
    }

    @Bean
    SecurityFilterChain courseApi(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.GET, "/", "/index.html", "/assets/**", "/images/**",
                        "/favicon.ico", "/*.svg", "/health").permitAll());
        return configure(http, "");
    }

    private SecurityFilterChain configure(HttpSecurity http, String prefix) throws Exception {
        CookieCsrfTokenRepository tokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
        tokens.setCookieCustomizer(cookie -> cookie.path("/").sameSite("Lax"));
        return http
                .csrf(csrf -> csrf.csrfTokenRepository(tokens)
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .requestCache(cache -> cache.disable())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, prefix + "/csrf", prefix + "/restaurants/menu",
                                prefix + "/restaurant/*/menu").permitAll()
                        .requestMatchers(HttpMethod.POST, prefix + "/signup", prefix + "/login").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((req, res, ex) -> res.setStatus(401))
                        .accessDeniedHandler((req, res, ex) -> res.setStatus(403)))
                .formLogin(login -> login.loginPage("/login").loginProcessingUrl(prefix + "/login")
                        .successHandler((req, res, auth) -> res.setStatus(200))
                        .failureHandler((req, res, ex) -> res.setStatus(401)))
                .logout(logout -> logout.logoutUrl(prefix + "/logout")
                        .logoutSuccessHandler((req, res, auth) -> res.setStatus(200)))
                .build();
    }
}
