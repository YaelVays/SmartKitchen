package com.example.smartrefrigerator.entities;

/**
 * מקום האחסון של מוצר במטבח.
 * השמות זהים למחרוזות ש-FoodItem.getStorageType() מחזיר ללקוח.
 */
public enum StorageType {
    REFRIGERATED, // מקרר
    FROZEN,       // מקפיא
    CABINET       // ארון / מדף
}
