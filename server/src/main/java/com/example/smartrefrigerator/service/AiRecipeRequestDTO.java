package com.example.smartrefrigerator.service;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * בקשת השף לקבלת מתכון מה-AI המקומי (Ollama).
 * לדוגמה: "משהו מהיר עם עוף וירקות" / "ארוחת צהריים טבעונית".
 * exclude (אופציונלי) - שמות מתכונים שכבר הוצעו ושאין להציע שוב.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AiRecipeRequestDTO {

    @NotBlank(message = "יש לתאר מה תרצה לבשל")
    private String request;

    private List<String> exclude;
}
