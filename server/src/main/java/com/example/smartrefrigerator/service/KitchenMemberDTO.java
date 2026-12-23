package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.UserRole;

import java.time.LocalDateTime;

/**
 * חבר בצוות המטבח, לתצוגה במסך "צוות המטבח".
 *
 * headChef – האם זה השף הראשי של המטבח.
 * me       – האם זה המשתמש שמבקש את הרשימה (כדי שהלקוח יסמן "אתה").
 */
public record KitchenMemberDTO(
        Long id,
        String userName,
        UserRole role,
        LocalDateTime joinedAt,
        boolean headChef,
        boolean me
) {
}
