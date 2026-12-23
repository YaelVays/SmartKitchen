package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.ShoppingListItem;
import com.example.smartrefrigerator.repositories.ShoppingListItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * נקודה אחת שדרכה מבקשים "צריך לקנות את המוצר הזה" – בין אם ידנית (שף/קונה)
 * ובין אם אוטומטית (מוצר נגמר, פג תוקף, חסר למתכון).
 *
 * פריט שנרכש נשאר ברשימת הקניות כשהוא מסומן "נרכש", ולכן לכל שם מוצר יש
 * לכל היותר שורה אחת ברשימת הקניות של כל מטבח:
 *  • כבר ממתין לרכישה          → לא עושים כלום.
 *  • קיים אבל מסומן כנרכש     → מחזירים אותו למצב "לרכישה" עם הכמות החדשה.
 *  • לא קיים ברשימה            → נוצרת שורה חדשה.
 */
@Service
@RequiredArgsConstructor
public class ShoppingListRestocker {

    private final ShoppingListItemRepository repository;

    /**
     * @return הפריט שנוסף או הוחזר לרשימה; ריק אם הוא כבר ממתין לרכישה (לא בוצע שינוי).
     */
    public Optional<ShoppingListItem> request(Kitchen kitchen, String rawName, double quantity, String unit) {
        if (kitchen == null || rawName == null || rawName.isBlank()) {
            return Optional.empty();
        }
        String name = rawName.trim();

        // מחפשים רק ברשימת הקניות של המטבח הזה
        List<ShoppingListItem> sameName = repository.findByKitchen(kitchen).stream()
                .filter(s -> s.getName() != null && s.getName().trim().equalsIgnoreCase(name))
                .toList();

        boolean alreadyPending = sameName.stream().anyMatch(s -> !Boolean.TRUE.equals(s.getIsPurchased()));
        if (alreadyPending) {
            return Optional.empty();
        }

        // אין שורה כזו -> חדשה; יש שורה שנרכשה -> משתמשים בה מחדש
        ShoppingListItem item = sameName.isEmpty() ? new ShoppingListItem() : sameName.get(0);
        if (item.getId() == null) {
            item.setName(name);
            item.setKitchen(kitchen);
            item.setCreatedAt(LocalDateTime.now());
        }
        item.setQuantity(quantity > 0 ? quantity : 1.0);
        item.setUnit(unit != null && !unit.isBlank() ? unit : "unit");
        item.setIsPurchased(false);
        item.setPurchasedAt(null);
        return Optional.of(repository.save(item));
    }
}
