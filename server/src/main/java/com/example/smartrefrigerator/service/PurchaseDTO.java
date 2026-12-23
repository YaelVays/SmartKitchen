package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Category;
import com.example.smartrefrigerator.entities.StorageType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/**
 * הנתונים שהקונה שולח כשהוא מסמן פריט כ"נרכש".
 * כל השדות אופציונליים: מה שחסר מושלם ממילון הסיווג.
 * למוצר שאינו במילון – קטגוריה ומקום אחסון הם חובה (אחרת הרכישה נדחית).
 */
@Getter
@Setter
@NoArgsConstructor
public class PurchaseDTO {
    private Category category;
    private StorageType storageType;
    private LocalDate expiryDate;
}
