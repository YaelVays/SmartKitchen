package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.FrozenItem;
import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.repositories.FrozenItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FrozenItemService {

    private final FrozenItemRepository frozenItemRepository;
    private final CurrentUserService currentUserService;

    public boolean findCookOrBakeItems() {
        Kitchen kitchen = currentUserService.getCurrentKitchen();
        return frozenItemRepository.existsByKitchenAndCookTrue(kitchen)
                && frozenItemRepository.existsByKitchenAndBakeTrue(kitchen);
    }
}
