package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.entities.User;
import com.example.smartrefrigerator.entities.UserRole;
import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
import com.example.smartrefrigerator.service.KitchenService;
import com.example.smartrefrigerator.service.RegisterDTO;
import com.example.smartrefrigerator.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final KitchenService kitchenService;

    /**
     * הרשמה: יצירת משתמש חדש במטבח קיים או במטבח חדש.
     * מחזיר רק פרטים בסיסיים (בלי סיסמה ובלי נתוני המטבח המלאים).
     */
    @PostMapping("/add")
    public Map<String, Object> add(@Valid @RequestBody RegisterDTO dto) {
        User user = kitchenService.register(dto);
        return Map.of(
                "id", user.getId(),
                "userName", user.getCredential().getUserName(),
                "role", user.getRole().name(),
                "kitchenId", user.getKitchen().getId(),
                "kitchenName", user.getKitchen().getName()
        );
    }

    @PutMapping("/{id}")
    public User update(@PathVariable Long id, @RequestBody User user) {
        user.setId(id);
        return userService.updateUser(user);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        userService.deleteUser(id);
    }

    @GetMapping("/{id}")
    public User getById(@PathVariable Long id) {
        return userService.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    @GetMapping
    public List<User> getAll() {
        return userService.findAll();
    }

    @GetMapping("/role/{role}")
    public List<User> getByRole(@PathVariable UserRole role) {
        List<User> users = userService.findByRole(role)
                .orElseThrow(() -> new ResourceNotFoundException("No users with this role"));

        if (users.isEmpty()) {
            throw new ResourceNotFoundException("No users found");
        }

        return users;
    }
}