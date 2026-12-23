package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.service.FrozenItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/frozen")
@RequiredArgsConstructor
public class FrozenItemController {

    private final FrozenItemService frozenItemService;

    // בדיקה אם יש גם Cook וגם Bake
    @GetMapping("/cook-bake-exists")
    public boolean checkCookBake() {
        return frozenItemService.findCookOrBakeItems();
    }
}