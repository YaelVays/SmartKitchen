package com.example.smartrefrigerator.Jwt;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * יצירה ואימות של טוקני JWT.
 *
 * מפתח החתימה נקרא מהמאפיין jwt.secret (משתנה הסביבה JWT_SECRET), ולעולם אינו כתוב בקוד.
 * אם לא הוגדר מפתח – נוצר מפתח אקראי בכל הפעלה של השרת: נוח לפיתוח מקומי,
 * אבל כל הטוקנים הקיימים מתבטלים בהפעלה מחדש (המשתמשים יתבקשו להתחבר שוב).
 */
@Slf4j
@Component
public class JwtUtil {

    private static final int MIN_SECRET_BYTES = 32; // HS256 דורש מפתח של 256 ביט לפחות

    private final SecretKey key;
    private final long expirationMillis;

    public JwtUtil(@Value("${jwt.secret:}") String secret,
                   @Value("${jwt.expiration-minutes:60}") long expirationMinutes) {
        this.key = createKey(secret);
        this.expirationMillis = expirationMinutes * 60_000;
    }

    private static SecretKey createKey(String secret) {
        if (secret == null || secret.isBlank()) {
            log.warn("JWT_SECRET is not set - using a random key. Tokens will be invalid after a server restart.");
            return Keys.secretKeyFor(SignatureAlgorithm.HS256);
        }
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least " + MIN_SECRET_BYTES + " characters long");
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    public String generateToken(String username, String role) {
        return Jwts.builder()
                .setSubject(username)
                .claim("role", role)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + expirationMillis))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    public Claims extractClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}
