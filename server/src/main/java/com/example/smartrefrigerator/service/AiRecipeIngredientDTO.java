package com.example.smartrefrigerator.service;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * מצרך בודד בתוך טיוטת מתכון שהתקבלה מה-AI המקומי.
 * available / enough / inStock* מחושבים בשרת לפי השוואה למלאי בפועל (לא מגיעים מה-AI).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiRecipeIngredientDTO {
    private String name;
    private double quantity;
    private String unit;
    /** קיים במלאי (כמות גדולה מאפס) */
    private boolean available;
    /** הכמות במלאי מספיקה למתכון */
    private boolean enough;
    private Double inStockQuantity;
    private String inStockUnit;
}
