package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.entities.PerishableItem;
import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
import com.example.smartrefrigerator.service.PerishableItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/perishable")
@RequiredArgsConstructor
public class PerishableItemController {

    private final PerishableItemService perishableItemService;

    // כל המוצרים שדורשים קירור
    @GetMapping("/refrigerated/{b}")
    public ResponseEntity<List<PerishableItem>> getRefrigerated(@PathVariable boolean b) {
        return  ResponseEntity.ok(perishableItemService.findAllRefrigeratedItems(b));
    }
}