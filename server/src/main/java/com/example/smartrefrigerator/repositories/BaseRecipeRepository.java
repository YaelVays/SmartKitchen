package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.BaseRecipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BaseRecipeRepository extends JpaRepository<BaseRecipe, Long> {
}
