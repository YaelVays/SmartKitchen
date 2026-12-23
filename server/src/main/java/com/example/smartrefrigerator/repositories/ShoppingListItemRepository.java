package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.ShoppingListItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ShoppingListItemRepository extends JpaRepository<ShoppingListItem, Long> {
    List<ShoppingListItem> findByIsPurchasedFalse();
    List<ShoppingListItem> findByIsPurchasedTrue();
    List<ShoppingListItem> findByNameContainingIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);

    // ───── שאילתות לפי מטבח: לכל מטבח רשימת קניות משלו ─────

    List<ShoppingListItem> findByKitchen(Kitchen kitchen);

    Optional<ShoppingListItem> findByIdAndKitchen(Long id, Kitchen kitchen);

    List<ShoppingListItem> findByKitchenAndIsPurchased(Kitchen kitchen, Boolean isPurchased);

    List<ShoppingListItem> findByKitchenAndNameContainingIgnoreCase(Kitchen kitchen, String name);
}