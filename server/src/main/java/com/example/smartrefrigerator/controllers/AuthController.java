package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.Jwt.JwtUtil;
import com.example.smartrefrigerator.entities.*;
import com.example.smartrefrigerator.exceptions.UnauthorizedException;
import com.example.smartrefrigerator.repositories.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody Credential cred) {

        String username = cred.getUserName();
        String password = cred.getPassword();

        User user = userRepository
                .findByCredentialUserName(username)
                .orElseThrow(() -> new UnauthorizedException("User not found"));

        if (!passwordEncoder.matches(password, user.getCredential().getPassword())) {
            throw new UnauthorizedException("Wrong password");
        }

        String role = "ROLE_" + user.getRole().name();
        String token = jwtUtil.generateToken(username, role);
        return ResponseEntity.ok(token);
    }
}
