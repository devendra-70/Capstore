package com.capstore.capstore.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig {

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                // MAPPING 1: For all /api endpoints (including /login-test)
                registry.addMapping("/api/**")
                        .allowedOrigins("http://localhost:5173", "http://127.0.0.1:5173")
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS") // CRITICAL: Allow OPTIONS
                        .allowedHeaders("*")
                        .allowCredentials(true);

                // MAPPING 2: For the /logout endpoint
                registry.addMapping("/logout")
                        .allowedOrigins("http://localhost:5173", "http://127.0.0.1:5173")
                        .allowedMethods("POST", "OPTIONS") // CRITICAL: Allow OPTIONS
                        .allowedHeaders("*")
                        .allowCredentials(true);
            }
        };
    }
}