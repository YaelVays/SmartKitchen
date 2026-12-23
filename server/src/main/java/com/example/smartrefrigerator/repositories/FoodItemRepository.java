// src/main/java/com/example/smartrefrigerator/repositories/FoodItemRepository.java
package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.Category;
import com.example.smartrefrigerator.entities.FoodItem;
import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {

    Optional<FoodItem> findByName(String name);

    List<FoodItem> findFoodItemByCategory(Category category);

    /** מוצרים שתאריך תפוגתם עבר */
    List<FoodItem> findByExpiryDateBefore(LocalDate date);

    /** מוצרים שכמותם קטנה מ/שווה לערך נתון (לאיתור כמות אפס) */
    List<FoodItem> findByQuantityLessThanEqual(double quantity);

    boolean existsByName(String name);

    // ───── שאילתות לפי מטבח: כל מטבח רואה רק את המלאי שלו ─────

    List<FoodItem> findByKitchen(Kitchen kitchen);

    Optional<FoodItem> findByIdAndKitchen(Long id, Kitchen kitchen);

    /** שם מוצר ייחודי בתוך המטבח (לשני מטבחים יכול להיות מוצר באותו שם) */
    boolean existsByKitchenAndName(Kitchen kitchen, String name);

    List<FoodItem> findByKitchenAndCategory(Kitchen kitchen, Category category);

    List<FoodItem> findByKitchenAndExpiryDateBefore(Kitchen kitchen, LocalDate date);

    // מוצרים שמשתמש הוסיף / לקח – לניתוק הקשר לפני הסרת המשתמש
    List<FoodItem> findByAddedBy(User user);

    List<FoodItem> findByTakenBy(User user);
}
//package com.example.smartrefrigerator.repositories;
//
//import com.example.smartrefrigerator.entities.Category;
//import com.example.smartrefrigerator.entities.FoodItem;
//import org.springframework.data.jpa.repository.JpaRepository;
//import org.springframework.stereotype.Repository;
//
//import java.time.LocalDate;
//import java.util.List;
//import java.util.Optional;
//
//@Repository
//public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {
//    Optional<FoodItem> findByName(String name);
//    List<FoodItem> findFoodItemByCategory(Category category);
//    List<FoodItem> findByExpiryDateBefore(LocalDate date);
//
//}
