package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.service.CurrentUserService;
import com.example.smartrefrigerator.service.KitchenMemberDTO;
import com.example.smartrefrigerator.service.KitchenService;
import com.example.smartrefrigerator.service.KitchenSummaryDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/kitchens")
@RequiredArgsConstructor
public class KitchenController {

    private final KitchenService kitchenService;
    private final CurrentUserService currentUserService;

    /**
     * רשימת כל המטבחים עם מספר המקומות הפנויים – למסך ההרשמה.
     * ציבורי (בלי התחברות), כי הנרשם עדיין אינו משתמש במערכת.
     */
    @GetMapping
    public ResponseEntity<List<KitchenSummaryDTO>> listKitchens() {
        return ResponseEntity.ok(kitchenService.listKitchens());
    }

    /** המטבח של המשתמש המחובר – להצגת שם המטבח בלקוח. */
    @GetMapping("/mine")
    public ResponseEntity<KitchenSummaryDTO> myKitchen() {
        return ResponseEntity.ok(kitchenService.summarize(currentUserService.getCurrentKitchen()));
    }

    /** צוות המטבח של המשתמש המחובר (כל חבר במטבח רשאי לראות). */
    @GetMapping("/mine/members")
    public ResponseEntity<List<KitchenMemberDTO>> members() {
        return ResponseEntity.ok(kitchenService.listMembers());
    }

    /** עזיבת המטבח: החשבון של המשתמש המחובר נמחק. */
    @DeleteMapping("/mine/members/me")
    public ResponseEntity<Void> leave() {
        kitchenService.leaveKitchen();
        return ResponseEntity.noContent().build();
    }

    /** הסרת חבר מהמטבח – השף הראשי בלבד (נבדק ב-KitchenService). */
    @DeleteMapping("/mine/members/{userId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long userId) {
        kitchenService.removeMember(userId);
        return ResponseEntity.noContent().build();
    }
}
