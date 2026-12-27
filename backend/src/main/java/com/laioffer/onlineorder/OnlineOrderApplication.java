package com.laioffer.onlineorder;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
// Evict cart entries after the database transaction has committed.
@EnableCaching(order = Integer.MAX_VALUE - 1)
public class OnlineOrderApplication {
    public static void main(String[] args) {
        SpringApplication.run(OnlineOrderApplication.class, args);
    }
}
