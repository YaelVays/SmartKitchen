// src/main/java/com/example/smartrefrigerator/service/FoodItemDTO.java
package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Category;
import com.example.smartrefrigerator.entities.StorageType;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDate;

/**
 * DTO להוספה/עדכון של FoodItem.
 *
 * קטגוריה ומקום אחסון:
 *  • אם נשלחו (category / storageType) – משתמשים בהם (בחירה ידנית של המשתמש).
 *  • אם לא נשלחו – השרת משלים אותם ממילון הסיווג לפי שם המוצר.
 *  • אם לא נשלחו והמוצר אינו במילון – הבקשה נדחית (אין הכנסה בלי סיווג).
 *
 * תאימות לאחור (כשלא נשלח storageType):
 *  cook / bake בלבד             → מקפיא
 *  requiresRefrigeration=true  → מקרר
 *  requiresRefrigeration=false → ארון/מדף
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FoodItemDTO {

    @NotBlank(message = "שם המוצר הוא שדה חובה")
    private String name;

    @Positive(message = "הכמות חייבת להיות מספר חיובי")
    private double quantity;

    @NotBlank(message = "יחידת מידה היא שדה חובה")
    private String unit;

    // אופציונלי – אם חסר, מושלם ממילון הסיווג
    private Category category;

    // מקום האחסון: REFRIGERATED / FROZEN / CABINET. אופציונלי – אם חסר, מושלם ממילון הסיווג
    private StorageType storageType;

    // אופציונלי – אם חסר, מחושב לפי ימי חיי המדף של המוצר
    private LocalDate expiryDate;

    // שדות FrozenItem
    private Boolean cook;
    private Boolean bake;

    // שדות PerishableItem (תאימות לאחור – עדיף לשלוח storageType)
    private Boolean requiresRefrigeration;

    // קישור למשתמשים
    private Long idAdded;
    private Long idTaken;
}
