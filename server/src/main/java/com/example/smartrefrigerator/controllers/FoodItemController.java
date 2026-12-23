// src/main/java/com/example/smartrefrigerator/controllers/FoodItemController.java
package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.entities.*;
import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
import com.example.smartrefrigerator.service.FoodItemDTO;
import com.example.smartrefrigerator.service.ClassificationDTO;
import com.example.smartrefrigerator.service.CurrentUserService;
import com.example.smartrefrigerator.service.FoodItemService;
import com.example.smartrefrigerator.service.ProductClassifierService;
import com.example.smartrefrigerator.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/items")
@RequiredArgsConstructor
public class FoodItemController {

    private final FoodItemService foodItemService;
    private final UserService userService;
    private final ProductClassifierService classifier;
    private final CurrentUserService currentUserService;

    /**
     * סיווג מוצר לפי שם, לפי המילון של המטבח של המשתמש – למילוי אוטומטי בטפסים של הלקוח.
     * דוגמה: GET /items/classify?name=חלב
     * אם המוצר אינו במילון מוחזר known=false, והמשתמש נדרש לסווג ידנית.
     */
    @GetMapping("/classify")
    public ResponseEntity<ClassificationDTO> classify(@RequestParam String name) {
        return ResponseEntity.ok(
                classifier.classify(currentUserService.getCurrentKitchen(), name)
                        .map(ClassificationDTO::of)
                        .orElseGet(ClassificationDTO::unknown)
        );
    }

    /**
     * ימי חיי מדף ותאריך תפוגה מוצעים לצירוף של קטגוריה ומקום אחסון –
     * להצעת תאריך כשמסווגים ידנית מוצר חדש.
     * דוגמה: GET /items/shelf-life?category=DAIRY&storageType=REFRIGERATED
     */
    @GetMapping("/shelf-life")
    public ResponseEntity<Map<String, Object>> shelfLife(@RequestParam Category category,
                                                         @RequestParam StorageType storageType) {
        int days = classifier.defaultShelfLifeDays(category, storageType);
        return ResponseEntity.ok(Map.of(
                "shelfLifeDays", days,
                "expiryDate", LocalDate.now().plusDays(days).toString()
        ));
    }

    /** יצירת פריט */
    @PostMapping("/add")
    public ResponseEntity<FoodItem> addItem(@Valid @RequestBody FoodItemDTO dto) {
        return ResponseEntity.ok(foodItemService.addFoodItem(dto));
    }

    /** עדכון פריט */
    @PutMapping("/{id}")
    public ResponseEntity<FoodItem> update(@PathVariable Long id, @RequestBody FoodItemDTO dto) {
        return ResponseEntity.ok(foodItemService.updateFoodItem(id, dto));
    }

    /**
     * מחיקת פריט – מחזיר 204 No Content.
     * לפני המחיקה הפריט מתווסף אוטומטית לרשימת הקניות (בשירות).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        foodItemService.deleteFoodItem(id);
        return ResponseEntity.noContent().build();
    }

    /** לפי ID */
    @GetMapping("/{id}")
    public ResponseEntity<FoodItem> getById(@PathVariable Long id) {
        return ResponseEntity.ok(
                foodItemService.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + id))
        );
    }

    /** לפי שם */
    @GetMapping("/name/{name}")
    public ResponseEntity<FoodItem> getByName(@PathVariable String name) {
        return ResponseEntity.ok(
                foodItemService.findByName(name)
                        .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + name))
        );
    }

    /** לפי קטגוריה */
    @GetMapping("/category/{category}")
    public ResponseEntity<List<FoodItem>> getByCategory(@PathVariable Category category) {
        return ResponseEntity.ok(foodItemService.findByCategory(category));
    }

    /** פגי תוקף */
    @GetMapping("/expired")
    public ResponseEntity<List<FoodItem>> getExpired() {
        return ResponseEntity.ok(foodItemService.findExpiredItems());
    }

    /**
     * עיבוד פגי תוקף – מוסיף אותם לרשימת הקניות.
     * ניתן לקרוא ידנית או מתוזמן.
     */
    @PostMapping("/expired/process")
    public ResponseEntity<List<FoodItem>> processExpired() {
        return ResponseEntity.ok(foodItemService.processExpiredItems());
    }

    /** כל הפריטים */
    @GetMapping
    public ResponseEntity<List<FoodItem>> getAll() {
        return ResponseEntity.ok(foodItemService.findAll());
    }

    /** שיבוץ למשתמש */
    @PostMapping("/{itemId}/assign/{userId}")
    public ResponseEntity<FoodItem> assign(@PathVariable Long itemId, @PathVariable Long userId) {
        FoodItem item = foodItemService.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));
        User user = userService.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        return ResponseEntity.ok(foodItemService.assignToUser(item, user));
    }
}

//package com.example.smartrefrigerator.controllers;
//
//import com.example.smartrefrigerator.entities.*;
//import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
//import com.example.smartrefrigerator.service.FoodItemDTO;
//import com.example.smartrefrigerator.service.FoodItemService;
//import com.example.smartrefrigerator.service.UserService;
//import jakarta.validation.Valid;
//import lombok.RequiredArgsConstructor;
//import org.springframework.web.bind.annotation.*;
//
//import java.util.List;
//
//@RestController
//@RequestMapping("/items")
//@RequiredArgsConstructor
//public class FoodItemController {
//
//    private final FoodItemService foodItemService;
//    private final UserService userService;
//
//    // יצירת פריט
//    @PostMapping("/add")
//    public FoodItem addItem(@Valid @RequestBody FoodItemDTO dto) {
//        return foodItemService.addFoodItem(dto);
//    }
//
//    // עדכון פריט – תוקן: מקבל FoodItemDTO במקום FoodItem (שהוא abstract ולא ניתן לDeserialization)
//    @PutMapping("/{id}")
//    public FoodItem update(@PathVariable Long id, @RequestBody FoodItemDTO dto) {
//        return foodItemService.updateFoodItem(id, dto);
//    }
//
//    // מחיקה
//    @DeleteMapping("/{id}")
//    public void delete(@PathVariable Long id) {
//        foodItemService.deleteFoodItem(id);
//    }
//
//    // לפי ID
//    @GetMapping("/{id}")
//    public FoodItem getById(@PathVariable Long id) {
//        return foodItemService.findById(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Item not found"));
//    }
//
//    // לפי שם
//    @GetMapping("/name/{name}")
//    public FoodItem getByName(@PathVariable String name) {
//        return foodItemService.findByName(name)
//                .orElseThrow(() -> new ResourceNotFoundException("Item not found"));
//    }
//
//    // לפי קטגוריה
//    @GetMapping("/category/{category}")
//    public List<FoodItem> getByCategory(@PathVariable Category category) {
//        return foodItemService.findByCategory(category);
//    }
//
//    // פגי תוקף
//    @GetMapping("/expired")
//    public List<FoodItem> getExpired() {
//        return foodItemService.findExpiredItems();
//    }
//
//    // כל הפריטים
//    @GetMapping
//    public List<FoodItem> getAll() {
//        return foodItemService.findAll();
//    }
//
//    // שיבוץ למשתמש
//    @PostMapping("/{itemId}/assign/{userId}")
//    public FoodItem assign(@PathVariable Long itemId, @PathVariable User user) {
//        return foodItemService.assignToUser(
//                foodItemService.findById(itemId).orElseThrow(),
//                user
//        );
//    }
//}
