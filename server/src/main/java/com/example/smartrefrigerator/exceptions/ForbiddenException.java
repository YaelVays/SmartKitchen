package com.example.smartrefrigerator.exceptions;

/**
 * המשתמש מחובר, אבל לתפקיד שלו אין הרשאה לפעולה (HTTP 403).
 * להבדיל מ-UnauthorizedException (401) – שפירושו שהמשתמש אינו מזוהה כלל.
 */
public class ForbiddenException extends AppException {

    public ForbiddenException(String message) {
        super(message);
    }
}
