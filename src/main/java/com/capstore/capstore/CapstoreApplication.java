package com.capstore.capstore;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.session.data.redis.config.annotation.web.http.EnableRedisHttpSession;

@SpringBootApplication
@EnableRedisHttpSession // Enables Redis-backed session management
public class CapstoreApplication {

    public static void main(String[] args) {
        SpringApplication.run(CapstoreApplication.class, args);
    }
}