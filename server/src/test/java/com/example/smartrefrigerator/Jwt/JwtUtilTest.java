package com.example.smartrefrigerator.Jwt;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET = "unit-test-secret-key-at-least-32-characters";

    @Test
    void tokenCarriesUserNameAndRole() {
        JwtUtil jwt = new JwtUtil(SECRET, 60);
        Claims claims = jwt.extractClaims(jwt.generateToken("israel", "CHEF"));

        assertThat(claims.getSubject()).isEqualTo("israel");
        assertThat(claims.get("role", String.class)).isEqualTo("CHEF");
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        String token = new JwtUtil(SECRET, 60).generateToken("israel", "CHEF");
        JwtUtil otherServer = new JwtUtil("a-completely-different-secret-key-32-chars", 60);

        assertThatThrownBy(() -> otherServer.extractClaims(token)).isInstanceOf(JwtException.class);
    }

    @Test
    void expiredTokenIsRejected() {
        JwtUtil jwt = new JwtUtil(SECRET, -1);
        String token = jwt.generateToken("israel", "CHEF");

        assertThatThrownBy(() -> jwt.extractClaims(token)).isInstanceOf(JwtException.class);
    }

    @Test
    void shortSecretIsRefused() {
        assertThatThrownBy(() -> new JwtUtil("too-short", 60)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void missingSecretFallsBackToRandomKey() {
        JwtUtil jwt = new JwtUtil("", 60);
        assertThat(jwt.extractClaims(jwt.generateToken("noa", "SHOPPER")).getSubject()).isEqualTo("noa");
    }
}
