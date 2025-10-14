package com.capstore.capstore.controller;

import com.capstore.capstore.model.neo4j.User;
import com.capstore.capstore.repository.neo4j.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // 1. Sign-Up Endpoint
    @PostMapping("/signup")
    public ResponseEntity<String> registerUser(@RequestParam String username, @RequestParam String password) {

        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Username already taken.");
        }

        User newUser = new User();
        newUser.setUsername(username);
        // Save the hashed password to Neo4j
        newUser.setPassword(passwordEncoder.encode(password));

        userRepository.save(newUser);

        return ResponseEntity.status(HttpStatus.CREATED).body("User registered successfully.");
    }

    // 2. Login Test Endpoint (Requires Authorization header for success)
    @GetMapping("/login-test")
    public ResponseEntity<String> loginTest() {
        // If this endpoint is reached, the user has authenticated via HTTP Basic
        // and a session has been initiated/validated via Redis.
        return ResponseEntity.ok("Authentication successful and Redis session is active.");
    }
}