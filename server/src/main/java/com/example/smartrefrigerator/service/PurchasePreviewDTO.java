package com.example.smartrefrigerator.service;

/**
 * תשובה לשאלה "מה יקרה אם אסמן את הפריט הזה כנרכש?".
 *
 * inInventory=true          → המוצר כבר קיים במלאי; הכמות פשוט תתווסף אליו.
 * needsClassification=true  → הקונה חייב לסווג (מוצר לא מוכר) או לאשר (התאמה חלקית) לפני הרכישה.
 * suggestion                → הסיווג שהמילון מציע (known=false אם אין הצעה).
 */
public record PurchasePreviewDTO(
        boolean inInventory,
        boolean needsClassification,
        ClassificationDTO suggestion
) {
}
