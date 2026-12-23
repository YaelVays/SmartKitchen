package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.ProductClassification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProductClassificationRepository extends JpaRepository<ProductClassification, Long> {

    /** הרשומה שמטבח מסוים למד עבור שם מנורמל (לכל היותר אחת לכל מטבח) */
    Optional<ProductClassification> findByNameAndKitchen(String name, Kitchen kitchen);
}
