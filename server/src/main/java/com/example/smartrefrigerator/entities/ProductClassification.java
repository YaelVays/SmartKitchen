package com.example.smartrefrigerator.entities;

import jakarta.persistence.*;
import lombok.*;

/**
 * רשומה אחת במילון הסיווג: שם מוצר -> קטגוריה, מקום אחסון וימי חיי מדף.
 *
 * המילון נשמר בטבלה כדי שסיווג שהוגדר ידנית (למוצר חדש) יישמר גם אחרי
 * הפעלה מחדש של השרת. בזמן ריצה הרשומות מוחזקות ב-HashMap בתוך
 * ProductClassifierService לחיפוש מהיר לפי שם.
 */
@Entity
@Table(name = "product_classification",
        uniqueConstraints = @UniqueConstraint(columnNames = {"name", "kitchen_id"}))
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductClassification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** שם המוצר בצורתו המנורמלת (ללא רווחים מיותרים, אותיות קטנות) – המפתח במילון */
    @Column(nullable = false)
    private String name;

    /**
     * המטבח שהרשומה שייכת לו.
     * null = רשומה מהמילון ההתחלתי, המשותף לכל המטבחים.
     * לא null = סיווג שהמטבח הזה למד או שינה; הוא גובר על המילון המשותף, ורק אצלו.
     */
    @ManyToOne
    @JoinColumn(name = "kitchen_id")
    private Kitchen kitchen;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Category category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StorageType storageType;

    /** כמה ימים המוצר מחזיק מעמד מיום הכניסה למטבח (לחישוב תאריך תפוגה ברירת מחדל) */
    @Column(nullable = false)
    private int shelfLifeDays;
}
