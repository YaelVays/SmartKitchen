// src/main/java/com/example/smartrefrigerator/scheduler/ExpiredItemsScheduler.java
package com.example.smartrefrigerator.scheduler;

import com.example.smartrefrigerator.entities.FoodItem;
import com.example.smartrefrigerator.entities.ShoppingListItem;
import com.example.smartrefrigerator.repositories.FoodItemRepository;
import com.example.smartrefrigerator.service.ShoppingListRestocker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * תזמון אוטומטי:
 * - כל יום בחצות בודק אם יש מוצרים פגי תוקף או כמות 0
 * - אם כן – מוסיף אותם לרשימת הקניות (אם לא קיימים כבר)
 *
 * להפעלה יש להוסיף @EnableScheduling ל-SmartRefrigeratorApplication
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ExpiredItemsScheduler {

    private final FoodItemRepository foodItemRepository;
    private final ShoppingListRestocker shoppingListRestocker;

    // רץ כל יום בשעה 00:05
    @Scheduled(cron = "0 5 0 * * *")
    public void processExpiredAndEmptyItems() {
        log.info("ExpiredItemsScheduler: בודק מוצרים פגי תוקף וכמות אפס...");

        // מוצרים פגי תוקף
        List<FoodItem> expired = foodItemRepository.findByExpiryDateBefore(LocalDate.now());
        expired.forEach(item -> autoAddToShoppingList(item, "פג תוקף"));

        // מוצרים שכמותם 0
        List<FoodItem> empty = foodItemRepository.findByQuantityLessThanEqual(0);
        empty.forEach(item -> autoAddToShoppingList(item, "כמות אפס"));

        log.info("ExpiredItemsScheduler: נמצאו {} מוצרים פגי תוקף ו-{} מוצרים בכמות 0",
                expired.size(), empty.size());
    }

    private void autoAddToShoppingList(FoodItem item, String reason) {
        // פריט שכבר ברשימה כ"נרכש" חוזר למצב "לרכישה"; פריט שכבר ממתין – לא משתנה
        // המתזמן עובר על המוצרים של כל המטבחים; כל מוצר נוסף לרשימת הקניות של המטבח שלו
        shoppingListRestocker.request(item.getKitchen(), item.getName(),
                        Math.max(item.getQuantity(), 1.0), item.getUnit())
                .ifPresent(added -> log.info("נוסף לרשימת קניות: {} (סיבה: {})", item.getName(), reason));
    }
}
