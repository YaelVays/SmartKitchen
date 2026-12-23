package com.example.smartrefrigerator.service;

/**
 * פרטי מטבח לתצוגה: שם, כמה שפים וקונים יש בו, וכמה מקומות פנויים לכל תפקיד.
 * משמש במסך ההרשמה (בחירת מטבח) ובתפריט הלקוח (שם המטבח של המשתמש).
 */
public record KitchenSummaryDTO(
        Long id,
        String name,
        long chefs,
        long shoppers,
        long freeChefSlots,
        long freeShopperSlots,
        String headChefName
) {
}
