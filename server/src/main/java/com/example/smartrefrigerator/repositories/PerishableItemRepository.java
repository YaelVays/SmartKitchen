package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.PerishableItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PerishableItemRepository extends JpaRepository<PerishableItem, Long> {

    List<PerishableItem> findByRequiresRefrigerationTrue();
    List<PerishableItem> findByRequiresRefrigerationFalse();

    // לפי מטבח
    List<PerishableItem> findByKitchenAndRequiresRefrigeration(Kitchen kitchen, boolean requiresRefrigeration);
}
