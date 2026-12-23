package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.PerishableItem;
import com.example.smartrefrigerator.repositories.PerishableItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PerishableItemService {

    private final PerishableItemRepository perishableItemRepository;
    private final CurrentUserService currentUserService;

    public List<PerishableItem> findAllRefrigeratedItems(boolean b) {
        return perishableItemRepository.findByKitchenAndRequiresRefrigeration(
                currentUserService.getCurrentKitchen(), b);
    }
}