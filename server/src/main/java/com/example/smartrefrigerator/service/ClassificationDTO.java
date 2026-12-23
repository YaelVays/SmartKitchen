package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Category;
import com.example.smartrefrigerator.entities.StorageType;

import java.time.LocalDate;

/**
 * תשובת השרת לשאלה "איך מסווגים את המוצר הזה?".
 *
 * known=false  → המוצר אינו במילון; שאר השדות null והמשתמש חייב לסווג ידנית.
 * exact=false  → התאמה חלקית (לפי תחילת השם / צורת רבים) – כדאי שהמשתמש יאשר.
 */
public record ClassificationDTO(
        boolean known,
        boolean exact,
        Category category,
        StorageType storageType,
        Integer shelfLifeDays,
        LocalDate expiryDate
) {
    public static ClassificationDTO unknown() {
        return new ClassificationDTO(false, false, null, null, null, null);
    }

    public static ClassificationDTO of(ProductClassifierService.Match match) {
        return new ClassificationDTO(true, match.exact(), match.category(), match.storageType(),
                match.shelfLifeDays(), match.defaultExpiryDate());
    }
}
