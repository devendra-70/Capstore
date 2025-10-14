package com.capstore.capstore.config;

import com.capstore.capstore.service.CustomUserDetailsService;
import jakarta.servlet.http.HttpServletResponse; // ADD THIS IMPORT
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable()) // Disable CSRF for simplicity in API

                .authorizeHttpRequests(authorize -> authorize
                        // Allow public access for signup and accepting invitations
                        .requestMatchers("/api/auth/signup", "/api/capsules/invite/**").permitAll()
                        .anyRequest().authenticated() // All other requests require authentication
                )

                .userDetailsService(userDetailsService) // Use our Neo4j backed UserDetailsService

                .httpBasic(h -> h.realmName("Capstore")) // Use HTTP Basic for login

                .sessionManagement(session -> session
                        .maximumSessions(1) // Session is managed via Redis
                )

                // --- LOGOUT CONFIGURATION FOR API ---
                .logout(logout -> logout
                        .logoutUrl("/logout") // The default endpoint path
                        .invalidateHttpSession(true) // Crucial: Destroys the session in Redis
                        .deleteCookies("SESSION", "JSESSIONID") // Cleans up client-side cookies

                        // Set a simple 200 OK status on success instead of a browser redirect (302)
                        // This makes API testing much cleaner.
                        .logoutSuccessHandler((request, response, authentication) -> {
                            response.setStatus(HttpServletResponse.SC_OK);
                            response.getWriter().write("Successfully logged out.");
                            response.getWriter().flush();
                        })
                );

        return http.build();
    }

    // Bean for password hashing
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}