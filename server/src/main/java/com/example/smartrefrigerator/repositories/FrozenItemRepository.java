package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.FrozenItem;
import com.example.smartrefrigerator.entities.Kitchen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FrozenItemRepository extends JpaRepository<FrozenItem, Long> {

    boolean existsByCookTrue();
    boolean existsByBakeTrue();

    // לפי מטבח
    boolean existsByKitchenAndCookTrue(Kitchen kitchen);
    boolean existsByKitchenAndBakeTrue(Kitchen kitchen);
}
