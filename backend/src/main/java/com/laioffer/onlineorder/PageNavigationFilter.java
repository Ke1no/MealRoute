package com.laioffer.onlineorder;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Serve the React entry point for browser navigation only. JSON requests always reach security. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class PageNavigationFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String path = request.getServletPath();
        String accept = request.getHeader("Accept");
        boolean page = "GET".equals(request.getMethod()) && accept != null && accept.contains("text/html")
                && !path.startsWith("/api/") && !path.startsWith("/restaurant/")
                && !path.startsWith("/assets/") && !path.startsWith("/images/")
                && !path.equals("/restaurants/menu") && !path.equals("/health") && !path.equals("/csrf")
                && !path.contains(".");
        if (page) {
            request.getRequestDispatcher("/index.html").forward(request, response);
            return;
        }
        chain.doFilter(request, response);
    }
}
