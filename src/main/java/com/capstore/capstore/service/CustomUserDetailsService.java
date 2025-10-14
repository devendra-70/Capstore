package com.capstore.capstore.service;

import com.capstore.capstore.model.neo4j.User;
import com.capstore.capstore.repository.neo4j.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        // Returns a Spring Security User object for credential comparison
        return new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                user.getPassword(), // The stored, encoded password hash
                Collections.emptyList()
        );
    }
}