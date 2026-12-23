// src/main/java/com/example/smartrefrigerator/service/ShoppingListItemService.java
package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.*;
import com.example.smartrefrigerator.exceptions.BadRequestException;
import com.example.smartrefrigerator.exceptions.ForbiddenException;
import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
import com.example.smartrefrigerator.repositories.FoodItemRepository;
import com.example.smartrefrigerator.repositories.ShoppingListItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ShoppingListItemService {

    private final ShoppingListItemRepository repository;
    private final FoodItemRepository foodItemRepository;
    private final FoodItemService foodItemService;
    private final ProductClassifierService classifier;
    private final ShoppingListRestocker restocker;
    private final CurrentUserService currentUserService;

    // כל הפעולות מוגבלות לרשימת הקניות של המטבח של המשתמש המחובר

    public List<ShoppingListItem> getAllItems() {
        return repository.findByKitchen(currentUserService.getCurrentKitchen());
    }

    /** פריט לפי מזהה – רק אם הוא שייך למטבח הנוכחי (פריט של מטבח אחר נחשב "לא נמצא"). */
    public ShoppingListItem getItemById(Long id) {
        return repository.findByIdAndKitchen(id, currentUserService.getCurrentKitchen())
                .orElseThrow(() -> new ResourceNotFoundException("פריט ברשימת הקניות לא נמצא: " + id));
    }

    public ShoppingListItem createItem(ShoppingListItem item) {
        if (item == null || item.getName() == null || item.getName().trim().isEmpty()) {
            throw new BadRequestException("שם הפריט הוא שדה חובה");
        }
        if (item.getQuantity() == null || item.getQuantity() <= 0) {
            throw new BadRequestException("הכמות חייבת להיות גדולה מ-0");
        }
        if (item.getUnit() == null || item.getUnit().trim().isEmpty()) {
            throw new BadRequestException("יחידת מידה היא שדה חובה");
        }
        // פריט שנרכש נשאר ברשימה מסומן "נרכש". בקשה חוזרת לאותו מוצר מחזירה אותו
        // למצב "לרכישה" עם הכמות החדשה; רק פריט שעדיין ממתין לרכישה נחשב כפילות.
        return restocker.request(currentUserService.getCurrentKitchen(),
                        item.getName(), item.getQuantity(), item.getUnit())
                .orElseThrow(() -> new BadRequestException("מוצר זה קיים כבר ברשימת הקניות!"));
    }

    /**
     * עדכון פריט ברשימת הקניות.
     *
     * חוקי תפקידים:
     *  • קונה – היחיד שמורשה לסמן פריט כ"נרכש" (✓) – ראו purchaseItem.
     *          הפריט נכנס למלאי ונשאר ברשימה מסומן "נרכש", עד שהקונה מסיר אותו.
     *  • שף – היחיד שמורשה להחזיר פריט שנרכש למצב "לרכישה"
     *          (כשהמוצר נגמר במטבח או שצריך עוד ממנו).
     *  • שף ו/או קונה – יכולים לערוך שם/כמות/יחידה של פריט.
     */
    public ShoppingListItem updateItem(Long id, ShoppingListItem itemDetails) {
        ShoppingListItem item = getItemById(id);

        if (Boolean.TRUE.equals(itemDetails.getIsPurchased())) {
            // סימון "נרכש" בדרך הישנה (בלי נתוני סיווג) – הסיווג נלקח מהמילון בלבד
            return purchaseItem(id, null);
        }

        // החזרת פריט שנרכש למצב "לרכישה" – שף בלבד
        if (Boolean.FALSE.equals(itemDetails.getIsPurchased()) && Boolean.TRUE.equals(item.getIsPurchased())) {
            if (!getCurrentUserRole().contains("CHEF")) {
                throw new ForbiddenException("רק שף רשאי להחזיר פריט שנרכש לרשימת הקניות");
            }
            item.setIsPurchased(false);
            item.setPurchasedAt(null);
        }

        if (itemDetails.getName()     != null) item.setName(itemDetails.getName());
        if (itemDetails.getQuantity() != null) item.setQuantity(itemDetails.getQuantity());
        if (itemDetails.getUnit()     != null) item.setUnit(itemDetails.getUnit());

        item.setUpdatedAt(LocalDateTime.now());
        return repository.save(item);
    }

    public void deleteItem(Long id) {
        // getItemById מוודא שהפריט שייך למטבח הנוכחי
        repository.delete(getItemById(id));
    }

    public List<ShoppingListItem> getPendingItems() {
        return repository.findByKitchenAndIsPurchased(currentUserService.getCurrentKitchen(), false);
    }

    public List<ShoppingListItem> getPurchasedItems() {
        return repository.findByKitchenAndIsPurchased(currentUserService.getCurrentKitchen(), true);
    }

    public List<ShoppingListItem> searchByName(String name) {
        return repository.findByKitchenAndNameContainingIgnoreCase(currentUserService.getCurrentKitchen(), name);
    }

    // ─── עזר פנימי ──────────────────────────────────────────────────────────

    private String getCurrentUserRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null || auth.getAuthorities().isEmpty()) return "";
        return auth.getAuthorities().iterator().next().getAuthority();
    }

    /**
     * מה יקרה אם הקונה יסמן את הפריט כנרכש – כדי שהלקוח ידע אם לפתוח חלון סיווג.
     */
    public PurchasePreviewDTO previewPurchase(Long id) {
        ShoppingListItem item = getItemById(id);

        if (findInInventory(item.getName()) != null) {
            return new PurchasePreviewDTO(true, false, ClassificationDTO.unknown());
        }
        Optional<ProductClassifierService.Match> match =
                classifier.classify(currentUserService.getCurrentKitchen(), item.getName());
        boolean needsClassification = match.isEmpty() || !match.get().exact();
        ClassificationDTO suggestion = match.map(ClassificationDTO::of).orElseGet(ClassificationDTO::unknown);
        return new PurchasePreviewDTO(false, needsClassification, suggestion);
    }

    /**
     * סימון פריט כ"נרכש" (קונה בלבד): המוצר נכנס למלאי למקום האחסון המתאים,
     * ונשאר ברשימת הקניות מסומן "נרכש".
     *
     * @param purchase קטגוריה / מקום אחסון / תאריך תפוגה שהקונה בחר (אפשר null).
     *                 למוצר שאינו במילון הסיווג – קטגוריה ומקום אחסון הם חובה.
     */
    public ShoppingListItem purchaseItem(Long id, PurchaseDTO purchase) {
        String role = getCurrentUserRole();
        if (!role.contains("SHOPPER")) {
            throw new ForbiddenException("רק קונה רשאי לסמן פריט כנרכש");
        }
        ShoppingListItem item = getItemById(id);
        if (Boolean.TRUE.equals(item.getIsPurchased())) {
            throw new BadRequestException("הפריט כבר סומן כנרכש");
        }

        // אם הסיווג חסר, כאן נזרקת שגיאה – והפריט נשאר ברשימה במצב "לרכישה"
        addToInventory(item, purchase != null ? purchase : new PurchaseDTO());

        // הפריט נשאר ברשימה מסומן "נרכש"; הקונה מסיר אותו כשירצה,
        // והשף יכול להחזיר אותו למצב "לרכישה" כשצריך לקנות שוב
        item.setIsPurchased(true);
        item.setPurchasedAt(LocalDateTime.now());
        return repository.save(item);
    }

    /** מוצר קיים במלאי עם אותו שם (בלי להתחשב ברווחים ובאותיות גדולות/קטנות), או null. */
    private FoodItem findInInventory(String name) {
        if (name == null) return null;
        String wanted = name.trim();
        return foodItemRepository.findByKitchen(currentUserService.getCurrentKitchen()).stream()
                .filter(f -> f.getName() != null && f.getName().trim().equalsIgnoreCase(wanted))
                .findFirst().orElse(null);
    }

    /**
     * מכניס פריט שנרכש למלאי.
     *  • המוצר כבר קיים במלאי → הכמות מתווספת אליו (הוא נשאר במקום האחסון שלו).
     *  • מוצר חדש במלאי       → נוצר דרך FoodItemService, שמסווג אותו לפי המילון
     *                           (או לפי בחירת הקונה), מחשב תאריך תפוגה ולומד סיווג חדש.
     */
    private void addToInventory(ShoppingListItem shoppingItem, PurchaseDTO purchase) {
        FoodItem existingItem = findInInventory(shoppingItem.getName());
        if (existingItem != null) {
            // merge into the existing item instead of creating a duplicate name
            double add = shoppingItem.getQuantity();
            String from = shoppingItem.getUnit() == null ? "" : shoppingItem.getUnit().trim().toLowerCase();
            String to = existingItem.getUnit() == null ? "" : existingItem.getUnit().trim().toLowerCase();
            if (from.equals("kg") && to.equals("g")) add *= 1000;
            else if (from.equals("g") && to.equals("kg")) add /= 1000;
            else if (from.equals("l") && to.equals("ml")) add *= 1000;
            else if (from.equals("ml") && to.equals("l")) add /= 1000;
            existingItem.setQuantity(existingItem.getQuantity() + add);

            if (purchase.getExpiryDate() != null) {
                existingItem.setExpiryDate(purchase.getExpiryDate());
            } else if (existingItem.getExpiryDate() == null || existingItem.getExpiryDate().isBefore(LocalDate.now())) {
                existingItem.setExpiryDate(LocalDate.now().plusDays(shelfLifeDaysFor(existingItem)));
            }
            foodItemRepository.save(existingItem);
            return;
        }

        FoodItemDTO dto = FoodItemDTO.builder()
                .name(shoppingItem.getName().trim())
                .quantity(shoppingItem.getQuantity())
                .unit(shoppingItem.getUnit())
                .category(purchase.getCategory())
                .storageType(purchase.getStorageType())
                .expiryDate(purchase.getExpiryDate())
                .build();
        foodItemService.addFoodItem(dto);
    }

    /** ימי חיי מדף למוצר קיים: מהמילון אם מקום האחסון זהה, אחרת ברירת מחדל לפי קטגוריה ומקום אחסון. */
    private int shelfLifeDaysFor(FoodItem item) {
        StorageType storage = StorageType.valueOf(item.getStorageType());
        return classifier.classify(item.getKitchen(), item.getName())
                .filter(m -> m.storageType() == storage)
                .map(ProductClassifierService.Match::shelfLifeDays)
                .orElseGet(() -> classifier.defaultShelfLifeDays(item.getCategory(), storage));
    }
}

//package com.example.smartrefrigerator.service;
//
//import com.example.smartrefrigerator.entities.*;
//import com.example.smartrefrigerator.exceptions.UnauthorizedException;
//import com.example.smartrefrigerator.repositories.FoodItemRepository;
//import com.example.smartrefrigerator.repositories.ShoppingListItemRepository;
//import lombok.RequiredArgsConstructor;
//import org.springframework.security.core.Authentication;
//import org.springframework.security.core.context.SecurityContextHolder;
//import org.springframework.stereotype.Service;
//
//import java.time.LocalDate;
//import java.time.LocalDateTime;
//import java.util.List;
//
//@Service
//@RequiredArgsConstructor
//public class ShoppingListItemService {
//    private final ShoppingListItemRepository repository;
//    private final FoodItemRepository foodItemRepository; // להוספה אוטומטית למקרר
//
//    public List<ShoppingListItem> getAllItems() {
//        return repository.findAll();
//    }
//
//    public ShoppingListItem getItemById(Long id) {
//        return repository.findById(id)
//                .orElseThrow(() -> new BadRequestException("Shopping list item not found: " + id));
//    }
//
//    public ShoppingListItem createItem(ShoppingListItem item) {
//        if (item.getName() == null || item.getName().trim().isEmpty()) {
//            throw new BadRequestException("Item name is required");
//        }
//        if (item.getQuantity() == null || item.getQuantity() <= 0) {
//            throw new BadRequestException("Item quantity must be greater than 0");
//        }
//        if (item.getUnit() == null || item.getUnit().trim().isEmpty()) {
//            throw new BadRequestException("Item unit is required");
//        }
//        item.setIsPurchased(false);
//        item.setCreatedAt(LocalDateTime.now());
//        return repository.save(item);
//    }
//
//    /**
//     * עדכון פריט ברשימת הקניות.
//     *
//     * חוקי תפקידים (נאכפים בשרת):
//     *  • שף  – יכול להסיר סימון נרכש (isPurchased: true→false) בלבד.
//     *  • קונה – יכול לסמן כנרכש (isPurchased: false→true) בלבד.
//     *
//     * בנוסף, כאשר פריט מסומן כנרכש, הוא מתווסף אוטומטית למקרר.
//     */
//    public ShoppingListItem updateItem(Long id, ShoppingListItem itemDetails) {
//        ShoppingListItem item = getItemById(id);
//
//        if (itemDetails.getIsPurchased() != null) {
//            boolean newPurchasedValue = itemDetails.getIsPurchased();
//            String role = getCurrentUserRole();
//
//            // שף אינו רשאי לסמן כנרכש
//            if (role.contains("CHEF") && newPurchasedValue) {
//                throw new UnauthorizedException("שף אינו רשאי לסמן פריט כנרכש");
//            }
//            // קונה אינו רשאי להסיר סימון נרכש
//            if (role.contains("SHOPPER") && !newPurchasedValue) {
//                throw new UnauthorizedException("קונה אינו רשאי להסיר סימון נרכש");
//            }
//
//            item.setIsPurchased(newPurchasedValue);
//
//            if (newPurchasedValue) {
//                item.setPurchasedAt(LocalDateTime.now());
//                // הוספה אוטומטית למקרר בעת סימון כנרכש
//                addToFridge(item);
//            }
//        }
//
//        if (itemDetails.getName() != null) {
//            item.setName(itemDetails.getName());
//        }
//        if (itemDetails.getQuantity() != null) {
//            item.setQuantity(itemDetails.getQuantity());
//        }
//        if (itemDetails.getUnit() != null) {
//            item.setUnit(itemDetails.getUnit());
//        }
//
//        item.setUpdatedAt(LocalDateTime.now());
//        return repository.save(item);
//    }
//
//    public void deleteItem(Long id) {
//        repository.deleteById(id);
//    }
//
//    public List<ShoppingListItem> getPendingItems() {
//        return repository.findByIsPurchasedFalse();
//    }
//
//    public List<ShoppingListItem> getPurchasedItems() {
//        return repository.findByIsPurchasedTrue();
//    }
//
//    public List<ShoppingListItem> searchByName(String name) {
//        return repository.findByNameContainingIgnoreCase(name);
//    }
//
//    // ─── עזר פנימי ──────────────────────────────────────────────────────────────
//
//    /**
//     * מחזיר את ה-authority של המשתמש המחובר כרגע (למשל "ROLE_CHEF").
//     */
//    private String getCurrentUserRole() {
//        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
//        if (auth == null || auth.getAuthorities() == null || auth.getAuthorities().isEmpty()) {
//            return "";
//        }
//        return auth.getAuthorities().iterator().next().getAuthority();
//    }
//
//    /**
//     * מוסיף את הפריט שנרכש למקרר כ-PerishableItem עם ערכי ברירת מחדל.
//     * תאריך תפוגה: שבוע מהיום.
//     */
//    private void addToFridge(ShoppingListItem shoppingItem) {
//        PerishableItem fridgeItem = PerishableItem.builder()
//                .name(shoppingItem.getName())
//                .quantity(shoppingItem.getQuantity())
//                .unit(shoppingItem.getUnit())
//                .category(Category.OTHER)
//                .expiryDate(LocalDate.now().plusDays(7))
//                .requiresRefrigeration(true)
//                .addedBy(null)
//                .takenBy(null)
//                .build();
//        foodItemRepository.save(fridgeItem);
//    }
//}