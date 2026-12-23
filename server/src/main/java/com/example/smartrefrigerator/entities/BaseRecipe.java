package com.example.smartrefrigerator.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * מתכון בסיס ממאגר הידע (RAG). נטען אוטומטית מקובץ recipes-seed.txt בעליית השרת.
 * ingredientsText בפורמט: "קמח 250 g; ביצים 3 unit" (יחידות: g, kg, ml, l, unit).
 */
@Entity
@Table(name = "base_recipes")
@Getter
@Setter
@NoArgsConstructor
public class BaseRecipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 100)
    private String category;

    /** חלבי / בשרי / פרווה */
    @Column(length = 20)
    private String kosherType;

    @Column(length = 200)
    private String tags;

    private int preparationTime;

    @Column(length = 2000)
    private String ingredientsText;

    @Column(length = 6000)
    private String instructions;
}
