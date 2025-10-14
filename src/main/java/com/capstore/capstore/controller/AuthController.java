package com.capstore.capstore.controller;

import com.capstore.capstore.model.auth.LoginRequest;
import com.capstore.capstore.model.neo4j.User;
import com.capstore.capstore.repository.neo4j.UserRepository;
import com.capstore.capstore.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    /**
     * Handles new user registration.
     * Expects 'username' and 'password' as request parameters.
     */
    @PostMapping("/signup")
    public ResponseEntity<String> registerUser(@RequestParam String username, @RequestParam String password) {
        // Check if the username is already taken
        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Username already taken.");
        }

        // Create and save the new user
        User newUser = new User();
        newUser.setUsername(username);
        newUser.setPassword(passwordEncoder.encode(password));
        userRepository.save(newUser);

        return ResponseEntity.status(HttpStatus.CREATED).body("User registered successfully.");
    }

    /**
     * Handles user login and returns a JWT.
     * Expects a JSON body with 'username' and 'password'.
     */
    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        try {
            // Authenticate the user's credentials
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            loginRequest.getUsername(),
                            loginRequest.getPassword()
                    )
            );

            // Generate a JWT for the authenticated user
            String jwt = jwtService.generateToken(authentication.getName());

            // Return the token in a JSON object: {"accessToken": "..."}
            return ResponseEntity.ok(Map.of("accessToken", jwt));

        } catch (AuthenticationException ex) {
            // Handle incorrect username or password
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid username or password.");
        }
    }

    /**
     * A protected endpoint to get the current user's unique Neo4j ID.
     * Requires a valid JWT in the Authorization header.
     */
    @GetMapping("/me")
    public ResponseEntity<Long> getCurrentUserId(Principal principal) {
        String username = principal.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with username: " + username));
        return ResponseEntity.ok(user.getId());
    }
}