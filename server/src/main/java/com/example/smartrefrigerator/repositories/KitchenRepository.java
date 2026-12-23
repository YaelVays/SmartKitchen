package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.Kitchen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface KitchenRepository extends JpaRepository<Kitchen, Long> {

    boolean existsByNameIgnoreCase(String name);
}
