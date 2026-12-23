package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.FoodItem;
import com.example.smartrefrigerator.entities.Recipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import com.example.smartrefrigerator.entities.Kitchen;
import org.springframework.data.domain.Sort;
import java.util.Optional;

@Repository
public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    // חיפוש לפי שם
    List<Recipe> findByNameContainingIgnoreCase(String name);
    // מתכונים לפי זמן הכנה
    List<Recipe> findByPreparationTimeLessThanEqual(int minutes);
    List<Recipe> findAllByAvailableItemsContaining(FoodItem foodItem);

    // ───── שאילתות לפי מטבח: לכל מטבח מתכונים שמורים משלו ─────

    List<Recipe> findByKitchen(Kitchen kitchen, Sort sort);

    Optional<Recipe> findByIdAndKitchen(Long id, Kitchen kitchen);

    List<Recipe> findByKitchenAndNameContainingIgnoreCase(Kitchen kitchen, String name);

    List<Recipe> findByKitchenAndPreparationTimeLessThanEqual(Kitchen kitchen, int minutes);

}
