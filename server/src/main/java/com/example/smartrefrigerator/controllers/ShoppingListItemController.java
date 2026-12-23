package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.entities.ShoppingListItem;
import com.example.smartrefrigerator.service.PurchaseDTO;
import com.example.smartrefrigerator.service.PurchasePreviewDTO;
import com.example.smartrefrigerator.service.ShoppingListItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/shopping-list")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ShoppingListItemController {
    private final ShoppingListItemService service;

    @GetMapping
    public ResponseEntity<List<ShoppingListItem>> getAllItems() {
        List<ShoppingListItem> items = service.getAllItems();
        return ResponseEntity.ok(items);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ShoppingListItem> getItemById(@PathVariable Long id) {
        ShoppingListItem item = service.getItemById(id);
        return ResponseEntity.ok(item);
    }

    @PostMapping
    public ResponseEntity<ShoppingListItem> createItem(@RequestBody ShoppingListItem item) {
        ShoppingListItem created = service.createItem(item);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ShoppingListItem> updateItem(
            @PathVariable Long id,
            @RequestBody ShoppingListItem itemDetails) {
        ShoppingListItem updated = service.updateItem(id, itemDetails);
        return ResponseEntity.ok(updated);
    }

    /** מה יקרה בסימון "נרכש": האם המוצר כבר במלאי, והאם הקונה צריך לסווג אותו קודם. */
    @GetMapping("/{id}/purchase-preview")
    public ResponseEntity<PurchasePreviewDTO> previewPurchase(@PathVariable Long id) {
        return ResponseEntity.ok(service.previewPurchase(id));
    }

    /**
     * סימון פריט כ"נרכש" (קונה בלבד) והכנסתו למלאי.
     * הגוף אופציונלי: קטגוריה, מקום אחסון ותאריך תפוגה שהקונה בחר.
     */
    @PutMapping("/{id}/purchase")
    public ResponseEntity<ShoppingListItem> purchaseItem(
            @PathVariable Long id,
            @RequestBody(required = false) PurchaseDTO purchase) {
        return ResponseEntity.ok(service.purchaseItem(id, purchase));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        service.deleteItem(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/pending")
    public ResponseEntity<List<ShoppingListItem>> getPendingItems() {
        List<ShoppingListItem> items = service.getPendingItems();
        return ResponseEntity.ok(items);
    }

    @GetMapping("/purchased")
    public ResponseEntity<List<ShoppingListItem>> getPurchasedItems() {
        List<ShoppingListItem> items = service.getPurchasedItems();
        return ResponseEntity.ok(items);
    }

    @GetMapping("/search/{name}")
    public ResponseEntity<List<ShoppingListItem>> searchByName(@PathVariable String name) {
        List<ShoppingListItem> items = service.searchByName(name);
        return ResponseEntity.ok(items);
    }
}
