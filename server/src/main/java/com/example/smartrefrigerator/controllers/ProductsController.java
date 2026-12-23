package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.entities.FoodItem;
import com.example.smartrefrigerator.service.FoodItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
public class ProductsController {

    private final FoodItemService foodItemService;

    @GetMapping
    public List<FoodItem> getAllProducts() {
        return foodItemService.findAll();
    }
}
