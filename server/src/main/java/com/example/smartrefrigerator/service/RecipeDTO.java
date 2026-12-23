package com.example.smartrefrigerator.service;

import jakarta.validation.constraints.*;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecipeDTO {

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Description is required")
    private String description;

    @NotBlank(message = "Instructions are required")
    private String instructions;

    @Min(value = 1, message = "Preparation time must be at least 1 minute")
    private int preparationTime;

    @NotNull(message = "Items list cannot be null")
    @Size(min = 1, message = "At least one item is required")
    private List<@NotBlank(message = "Item cannot be empty") String> items;
}