// src/main/java/com/example/smartrefrigerator/service/FoodItemService.java
package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.*;
import com.example.smartrefrigerator.exceptions.BadRequestException;
import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
import com.example.smartrefrigerator.repositories.FoodItemRepository;
import com.example.smartrefrigerator.repositories.RecipeRepository;
import com.example.smartrefrigerator.repositories.ShoppingListItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class FoodItemService {

    private final FoodItemRepository foodItemRepository;
    private final UserService userService;
    private final ShoppingListItemRepository shoppingListItemRepository;
    private final RecipeRepository recipeRepository;
    private final ProductClassifierService classifier;
    private final ShoppingListRestocker shoppingListRestocker;
    private final CurrentUserService currentUserService;

    /**
     * הוספת מוצר חדש למלאי.
     *
     * קטגוריה ומקום אחסון נקבעים כך:
     *  1. מה שנשלח ב-DTO (בחירה ידנית של המשתמש) – גובר.
     *  2. מה שחסר – מושלם ממילון הסיווג לפי שם המוצר.
     *  3. אם עדיין חסר (מוצר שאינו במילון ולא סווג ידנית) – הבקשה נדחית.
     *
     * סיווג ידני שונה ממה שבמילון (או מוצר חדש לגמרי) נשמר במילון לפעמים הבאות.
     */
    public FoodItem addFoodItem(FoodItemDTO dto) {
        FoodItem saved = createItem(dto);
        rememberClassification(saved, dto.getExpiryDate());
        return saved;
    }

    /** יוצר ושומר מוצר חדש לפי ה-DTO (בלי לעדכן את המילון). */
    private FoodItem createItem(FoodItemDTO dto) {
        // המוצר נוצר תמיד במטבח של המשתמש המחובר
        Kitchen kitchen = currentUserService.getCurrentKitchen();

        User u1 = null;
        if (dto.getIdAdded() != null) {
            u1 = userService.findById(dto.getIdAdded())
                    .filter(u -> sameKitchen(u.getKitchen(), kitchen))
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        }

        if (foodItemRepository.existsByKitchenAndName(kitchen, dto.getName())) {
            throw new BadRequestException("The product already exists with that name");
        }

        Optional<ProductClassifierService.Match> match = classifier.classify(kitchen, dto.getName());

        Category category = dto.getCategory() != null
                ? dto.getCategory()
                : match.map(ProductClassifierService.Match::category).orElse(null);

        StorageType storage = requestedStorage(dto);
        if (storage == null) {
            storage = match.map(ProductClassifierService.Match::storageType).orElse(null);
        }

        if (category == null || storage == null) {
            throw new BadRequestException("המוצר \"" + dto.getName()
                    + "\" אינו מוכר במילון הסיווג. יש לבחור קטגוריה ומקום אחסון.");
        }

        LocalDate expiryDate = dto.getExpiryDate() != null
                ? dto.getExpiryDate()
                : LocalDate.now().plusDays(shelfLifeDays(match, category, storage));

        FoodItem foodItem;
        if (storage == StorageType.FROZEN) {
            foodItem = FrozenItem.builder()
                    .name(dto.getName())
                    .quantity(dto.getQuantity())
                    .unit(dto.getUnit())
                    .category(category)
                    .expiryDate(expiryDate)
                    .addedBy(u1)
                    .takenBy(null)
                    .kitchen(kitchen)
                    .cook(Boolean.TRUE.equals(dto.getCook()))
                    .bake(Boolean.TRUE.equals(dto.getBake()))
                    .build();
        } else {
            foodItem = PerishableItem.builder()
                    .name(dto.getName())
                    .quantity(dto.getQuantity())
                    .unit(dto.getUnit())
                    .category(category)
                    .expiryDate(expiryDate)
                    .addedBy(u1)
                    .takenBy(null)
                    .kitchen(kitchen)
                    .requiresRefrigeration(storage == StorageType.REFRIGERATED)
                    .build();
        }

        return foodItemRepository.save(foodItem);
    }

    /**
     * מקום האחסון שהמשתמש ביקש במפורש ב-DTO, או null אם לא ביקש.
     * storageType גובר; בלעדיו נשענים על השדות הישנים (cook/bake או requiresRefrigeration).
     * אם נשלחו גם שדות מקפיא וגם requiresRefrigeration – הבקשה דו-משמעית ולכן null.
     */
    private StorageType requestedStorage(FoodItemDTO dto) {
        if (dto.getStorageType() != null) {
            return dto.getStorageType();
        }
        boolean frozenFields = dto.getCook() != null || dto.getBake() != null;
        Boolean refrigeration = dto.getRequiresRefrigeration();
        if (frozenFields && refrigeration == null) {
            return StorageType.FROZEN;
        }
        if (!frozenFields && refrigeration != null) {
            return refrigeration ? StorageType.REFRIGERATED : StorageType.CABINET;
        }
        return null;
    }

    /** ימי חיי מדף: של המוצר במילון אם מקום האחסון זהה, אחרת ברירת מחדל לפי קטגוריה ומקום אחסון. */
    private int shelfLifeDays(Optional<ProductClassifierService.Match> match, Category category, StorageType storage) {
        if (match.isPresent() && match.get().storageType() == storage) {
            return match.get().shelfLifeDays();
        }
        return classifier.defaultShelfLifeDays(category, storage);
    }

    /**
     * שומר במילון של המטבח את הסיווג של המוצר, אם הוא שונה ממה שהמילון כבר יודע
     * (או שהמוצר חדש במילון).
     *
     * @param chosenExpiry תאריך תפוגה שהמשתמש הזין בעצמו (או null) – ממנו נגזרים ימי חיי המדף
     */
    private void rememberClassification(FoodItem item, LocalDate chosenExpiry) {
        Category category = item.getCategory();
        StorageType storage = StorageType.valueOf(item.getStorageType());

        Optional<ProductClassifierService.Match> match = classifier.classify(item.getKitchen(), item.getName());
        boolean alreadyKnown = match.isPresent()
                && match.get().category() == category
                && match.get().storageType() == storage;
        if (alreadyKnown) {
            return;
        }

        Integer days = null;
        if (chosenExpiry != null) {
            long between = ChronoUnit.DAYS.between(LocalDate.now(), chosenExpiry);
            if (between > 0) {
                days = (int) between;
            }
        }
        classifier.learn(item.getKitchen(), item.getName(), category, storage, days);
    }

    /**
     * עדכון מוצר קיים.
     * אם מקום האחסון עובר בין מקפיא ללא-מקפיא, סוג הישות משתנה (FrozenItem / PerishableItem)
     * ולכן המוצר נמחק ונוצר מחדש. בכל מקרה אחר – עדכון במקום.
     * שינוי ידני של קטגוריה או מקום אחסון נשמר גם במילון הסיווג.
     */
    public FoodItem updateFoodItem(Long id, FoodItemDTO dto) {
        FoodItem existing = findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found"));

        StorageType desired = requestedStorage(dto);
        boolean typeChanged = desired != null
                && (desired == StorageType.FROZEN) != (existing instanceof FrozenItem);

        if (typeChanged) {
            dto.setName(dto.getName() != null ? dto.getName() : existing.getName());
            dto.setQuantity(dto.getQuantity() >= 0 ? dto.getQuantity() : existing.getQuantity());
            dto.setUnit(dto.getUnit() != null ? dto.getUnit() : existing.getUnit());
            dto.setCategory(dto.getCategory() != null ? dto.getCategory() : existing.getCategory());
            dto.setExpiryDate(dto.getExpiryDate() != null ? dto.getExpiryDate() : existing.getExpiryDate());
            dto.setStorageType(desired);
            dto.setIdAdded(existing.getAddedBy() != null ? existing.getAddedBy().getId() : null);

            recipeRepository.findAllByAvailableItemsContaining(existing)
                    .forEach(recipe -> {
                        recipe.getAvailableItems().remove(existing);
                        recipeRepository.save(recipe);
                    });

            foodItemRepository.deleteById(id);
            foodItemRepository.flush(); // <-- כופה שליחת DELETE ל-DB מיד
            FoodItem recreated = createItem(dto);
            rememberClassification(recreated, null);
            return recreated;
        }

        Category oldCategory = existing.getCategory();
        String oldStorage = existing.getStorageType();

        if (dto.getName() != null && !dto.getName().isBlank())
            existing.setName(dto.getName());
        // FIX: ה-DTO תמיד נשלח עם quantity מהלקוח (טופס העדכון), כך שאפשר
        // לקבוע במפורש כמות 0 (לדוגמה: "השף השתמש בכל הכמות"). התנאי הקודם
        // (> 0) חסם בדיוק את המקרה הזה: הכמות בפועל לא התעדכנה ל-0,
        // למרות שהמערכת כבר הוסיפה את הפריט לרשימת הקניות כאילו נגמר.
        if (dto.getQuantity() >= 0)
            existing.setQuantity(dto.getQuantity());
        if (dto.getUnit() != null && !dto.getUnit().isBlank())
            existing.setUnit(dto.getUnit());
        if (dto.getCategory() != null)
            existing.setCategory(dto.getCategory());
        if (dto.getExpiryDate() != null)
            existing.setExpiryDate(dto.getExpiryDate());

        if (existing instanceof FrozenItem frozen) {
            if (dto.getCook() != null) frozen.setCook(dto.getCook());
            if (dto.getBake() != null) frozen.setBake(dto.getBake());
        } else if (existing instanceof PerishableItem perishable) {
            if (desired != null)
                perishable.setRequiresRefrigeration(desired == StorageType.REFRIGERATED);
        }

        if (dto.getQuantity() == 0) {
            autoAddToShoppingList(existing, "כמות אפס");
        }

        FoodItem saved = foodItemRepository.save(existing);

        // לומדים רק כשהסיווג השתנה בעדכון הזה – לא בכל עדכון כמות
        boolean classificationChanged = oldCategory != saved.getCategory()
                || !oldStorage.equals(saved.getStorageType());
        if (classificationChanged) {
            rememberClassification(saved, null);
        }
        return saved;
    }

    /**
     * מחיקת מוצר – מוסיף אוטומטית לרשימת הקניות לפני המחיקה.
     */
    public void deleteFoodItem(Long id) {
        FoodItem item = findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + id));

        // נתק מכל המתכונים שמשתמשים במוצר הזה
        recipeRepository.findAllByAvailableItemsContaining(item)
                .forEach(recipe -> {
                    recipe.getAvailableItems().remove(item);
                    recipeRepository.save(recipe);
                });

        autoAddToShoppingList(item, "מוצר הוסר מהמלאי");
        foodItemRepository.deleteById(id);
    }

    public List<FoodItem> processExpiredItems() {
        List<FoodItem> expired = findExpiredItems();
        for (FoodItem item : expired) {
            autoAddToShoppingList(item, "פג תוקף");
        }
        return expired;
    }

    /**
     * מבקש לקנות את המוצר מחדש. אם הוא כבר ברשימת הקניות כ"נרכש" – הוא חוזר למצב "לרכישה".
     */
    private void autoAddToShoppingList(FoodItem item, String reason) {
        // לרשימת הקניות של המטבח שהמוצר שייך אליו
        shoppingListRestocker.request(item.getKitchen(), item.getName(), item.getQuantity(), item.getUnit());
    }

    private static boolean sameKitchen(Kitchen a, Kitchen b) {
        return a != null && b != null && a.getId() != null && a.getId().equals(b.getId());
    }

    // ───── כל השליפות מוגבלות למטבח של המשתמש המחובר ─────

    /** מוצר לפי מזהה – רק אם הוא שייך למטבח הנוכחי (מוצר של מטבח אחר נחשב "לא קיים"). */
    public Optional<FoodItem> findById(Long id) {
        return foodItemRepository.findByIdAndKitchen(id, currentUserService.getCurrentKitchen());
    }

    public Optional<FoodItem> findByName(String name) {
        // never throws on duplicates: exact match first, then case-insensitive
        if (name == null) return Optional.empty();
        String wanted = name.trim();
        List<FoodItem> all = findAll();
        for (FoodItem f : all) {
            if (f.getName() != null && f.getName().equals(name)) return Optional.of(f);
        }
        return all.stream()
                .filter(f -> f.getName() != null && f.getName().trim().equalsIgnoreCase(wanted))
                .findFirst();
    }

    public List<FoodItem> findByCategory(Category category) {
        return foodItemRepository.findByKitchenAndCategory(currentUserService.getCurrentKitchen(), category);
    }

    public List<FoodItem> findExpiredItems() {
        return foodItemRepository.findByKitchenAndExpiryDateBefore(
                currentUserService.getCurrentKitchen(), LocalDate.now());
    }

    public FoodItem assignToUser(FoodItem item, User user) {
        // אפשר לשבץ מוצר רק לחבר באותו מטבח
        if (!sameKitchen(item.getKitchen(), user.getKitchen())) {
            throw new BadRequestException("המשתמש אינו שייך למטבח של המוצר");
        }
        item.setTakenBy(user);
        return foodItemRepository.save(item);
    }

    /** כל המלאי של המטבח הנוכחי. */
    public List<FoodItem> findAll() {
        return foodItemRepository.findByKitchen(currentUserService.getCurrentKitchen());
    }

    public List<String> getMissingItemsFromDTO(List<String> items) {
        List<String> missingItems = new ArrayList<>();
        for (String itemName : items) {
            if (findByName(itemName).isEmpty()) missingItems.add(itemName);
        }
        return missingItems;
    }

    public List<FoodItem> getAvailableFoodItems(List<String> items) {
        List<FoodItem> available = new ArrayList<>();
        for (String itemName : items) {
            findByName(itemName).ifPresent(available::add);
        }
        return available;
    }

    /**
     * מוריד כמות שימוש ממוצר במלאי לפי שם (משמש כשמתכון מסומן כ"הוכן").
     * הכמות לא יורדת מתחת ל-0. אם הכמות מתאפסת – הפריט מתווסף אוטומטית
     * לרשימת הקניות (בדיוק כמו במחיקת מוצר/עדכון כמות ל-0).
     *
     * @return true אם המוצר נמצא במלאי ועודכן, false אם לא נמצא (לדוגמה: עדיין לא נקנה).
     */
    public boolean consumeQuantityByName(String name, double amountUsed) {
        Optional<FoodItem> itemOpt = findByName(name);
        if (itemOpt.isEmpty()) {
            return false;
        }
        FoodItem item = itemOpt.get();
        double remaining = Math.max(0.0, item.getQuantity() - amountUsed);
        item.setQuantity(remaining);
        foodItemRepository.save(item);

        if (remaining <= 0) {
            autoAddToShoppingList(item, "נגמר בעת הכנת מתכון");
        }
        return true;
    }
}


//// src/main/java/com/example/smartrefrigerator/service/FoodItemService.java
//package com.example.smartrefrigerator.service;
//
//import com.example.smartrefrigerator.entities.*;
//import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
//import com.example.smartrefrigerator.repositories.FoodItemRepository;
//import com.example.smartrefrigerator.repositories.ShoppingListItemRepository;
//import lombok.RequiredArgsConstructor;
//import org.springframework.stereotype.Service;
//
//import java.time.LocalDate;
//import java.time.LocalDateTime;
//import java.util.ArrayList;
//import java.util.List;
//import java.util.Optional;
//
//@Service
//@RequiredArgsConstructor
//public class FoodItemService {
//
//    private final FoodItemRepository foodItemRepository;
//    private final UserService userService;
//    private final ShoppingListItemRepository shoppingListItemRepository;
//
//    /**
//     * הוספת מוצר חדש למלאי.
//     *
//     * לוגיקת סוג האחסון (לפי הDTO שמגיע מהלקוח):
//     *
//     *  1. cook != null || bake != null     → FrozenItem   (מקפיא)
//     *     - requiresRefrigeration מתעלמים ממנו
//     *
//     *  2. requiresRefrigeration == true    → PerishableItem (מקרר – קירור)
//     *     - חייב expiryDate
//     *
//     *  3. requiresRefrigeration == false   → PerishableItem (ארון / מדף)
//     *     - expiryDate אופציונלי
//     *
//     *  כל שאר המקרים → שגיאה
//     */
//    public FoodItem addFoodItem(FoodItemDTO dto) {
//        User u1 = null;
//        if (dto.getIdAdded() != null) {
//            u1 = userService.findById(dto.getIdAdded())
//                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
//        }
//
//        if (foodItemRepository.existsByName(dto.getName())) {
//            throw new com.example.smartrefrigerator.exceptions.BadRequestException(
//                    "The product already exists with that name");
//        }
//
//        FoodItem foodItem;
//
//        // ── מקרה 1: הקפאה ──
//        if (dto.getCook() != null || dto.getBake() != null) {
//            foodItem = FrozenItem.builder()
//                    .name(dto.getName())
//                    .quantity(dto.getQuantity())
//                    .unit(dto.getUnit())
//                    .category(dto.getCategory() != null ? dto.getCategory() : Category.OTHER)
//                    .expiryDate(LocalDate.now().plusDays(30))
//                    .addedBy(u1)
//                    .takenBy(null)
//                    .cook(Boolean.TRUE.equals(dto.getCook()))
//                    .bake(Boolean.TRUE.equals(dto.getBake()))
//                    .build();
//
//            // ── מקרה 2+3: קירור (true) או ארון (false) ──
//        } else if (dto.getRequiresRefrigeration() != null) {
//            if (Boolean.TRUE.equals(dto.getRequiresRefrigeration()) && dto.getExpiryDate() == null) {
//                throw new com.example.smartrefrigerator.exceptions.BadRequestException(
//                        "תאריך תפוגה הוא שדה חובה למוצרי קירור");
//            }
//            foodItem = PerishableItem.builder()
//                    .name(dto.getName())
//                    .quantity(dto.getQuantity())
//                    .unit(dto.getUnit())
//                    .category(dto.getCategory() != null ? dto.getCategory() : Category.OTHER)
//                    .expiryDate(dto.getExpiryDate())
//                    .addedBy(u1)
//                    .takenBy(null)
//                    .requiresRefrigeration(dto.getRequiresRefrigeration())
//                    .build();
//
//        } else {
//            throw new com.example.smartrefrigerator.exceptions.BadRequestException(
//                    "Invalid FoodItem DTO: missing required fields. " +
//                            "Supply cook/bake for frozen items, or requiresRefrigeration for perishable/cabinet items.");
//        }
//
//        return foodItemRepository.save(foodItem);
//    }
//
//    /**
//     * עדכון מוצר קיים.
//     */
//    public FoodItem updateFoodItem(Long id, FoodItemDTO dto) {
//        FoodItem existing = foodItemRepository.findById(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Food item not found"));
//
//        if (dto.getName() != null && !dto.getName().isBlank())
//            existing.setName(dto.getName());
//        if (dto.getQuantity() > 0)
//            existing.setQuantity(dto.getQuantity());
//        if (dto.getUnit() != null && !dto.getUnit().isBlank())
//            existing.setUnit(dto.getUnit());
//        if (dto.getCategory() != null)
//            existing.setCategory(dto.getCategory());
//        if (dto.getExpiryDate() != null)
//            existing.setExpiryDate(dto.getExpiryDate());
//
//        if (existing instanceof FrozenItem frozen) {
//            if (dto.getCook() != null) frozen.setCook(dto.getCook());
//            if (dto.getBake() != null) frozen.setBake(dto.getBake());
//        } else if (existing instanceof PerishableItem perishable) {
//            if (dto.getRequiresRefrigeration() != null)
//                perishable.setRequiresRefrigeration(dto.getRequiresRefrigeration());
//        }
//
//        if (dto.getQuantity() == 0) {
//            autoAddToShoppingList(existing, "כמות אפס");
//        }
//
//        return foodItemRepository.save(existing);
//    }
//
//    /**
//     * מחיקת מוצר – מוסיף אוטומטית לרשימת הקניות לפני המחיקה.
//     */
//    public void deleteFoodItem(Long id) {
//        FoodItem item = foodItemRepository.findById(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + id));
//
//        autoAddToShoppingList(item, "מוצר הוסר מהמלאי");
//        foodItemRepository.deleteById(id);
//    }
//
//    /**
//     * בדוק ועדכן מוצרים פגי תוקף – הוסף לרשימת קניות.
//     */
//    public List<FoodItem> processExpiredItems() {
//        List<FoodItem> expired = foodItemRepository.findByExpiryDateBefore(LocalDate.now());
//        for (FoodItem item : expired) {
//            autoAddToShoppingList(item, "פג תוקף");
//        }
//        return expired;
//    }
//
//    // ─── עזר פנימי ──────────────────────────────────────────────────────────
//
//    private void autoAddToShoppingList(FoodItem item, String reason) {
//        boolean alreadyInList = shoppingListItemRepository
//                .findByNameContainingIgnoreCase(item.getName())
//                .stream()
//                .anyMatch(s -> !s.getIsPurchased());
//
//        if (!alreadyInList) {
//            ShoppingListItem shoppingItem = new ShoppingListItem();
//            shoppingItem.setName(item.getName());
//            shoppingItem.setQuantity(item.getQuantity() > 0 ? item.getQuantity() : 1.0);
//            shoppingItem.setUnit(item.getUnit() != null ? item.getUnit() : "unit");
//            shoppingItem.setIsPurchased(false);
//            shoppingItem.setCreatedAt(LocalDateTime.now());
//            shoppingListItemRepository.save(shoppingItem);
//        }
//    }
//
//    // ─── שאר המתודות ────────────────────────────────────────────────────────
//
//    public Optional<FoodItem> findById(Long id) {
//        return foodItemRepository.findById(id);
//    }
//
//    public Optional<FoodItem> findByName(String name) {
//        return foodItemRepository.findByName(name);
//    }
//
//    public List<FoodItem> findByCategory(Category category) {
//        return foodItemRepository.findFoodItemByCategory(category);
//    }
//
//    public List<FoodItem> findExpiredItems() {
//        return foodItemRepository.findByExpiryDateBefore(LocalDate.now());
//    }
//
//    public FoodItem assignToUser(FoodItem item, User user) {
//        item.setTakenBy(user);
//        return foodItemRepository.save(item);
//    }
//
//    public List<FoodItem> findAll() {
//        return foodItemRepository.findAll();
//    }
//
//    public List<String> getMissingItemsFromDTO(List<String> items) {
//        List<String> missingItems = new ArrayList<>();
//        for (String itemName : items) {
//            if (findByName(itemName).isEmpty()) missingItems.add(itemName);
//        }
//        return missingItems;
//    }
//
//    public List<FoodItem> getAvailableFoodItems(List<String> items) {
//        List<FoodItem> available = new ArrayList<>();
//        for (String itemName : items) {
//            findByName(itemName).ifPresent(available::add);
//        }
//        return available;
//    }
//}