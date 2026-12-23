package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Credential;
import com.example.smartrefrigerator.entities.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * בקשת הרשמה.
 * הנרשם בוחר בדיוק אחת משתי האפשרויות:
 *  • kitchenId       – הצטרפות למטבח קיים.
 *  • newKitchenName  – הקמת מטבח חדש (הנרשם הוא החבר הראשון בו).
 */
@Getter
@Setter
@NoArgsConstructor
public class RegisterDTO {

    @Valid
    @NotNull(message = "שם משתמש וסיסמה הם שדות חובה")
    private Credential credential;

    @NotNull(message = "יש לבחור תפקיד")
    private UserRole role;

    private Long kitchenId;

    private String newKitchenName;
}
