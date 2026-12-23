package com.example.smartrefrigerator.entities;

import com.example.smartrefrigerator.service.RecipeIngredientView;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class Recipe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;

    @Column(length = 2000)
    private String description;

    @Column(length = 8000)
    private String instructions;
    private int preparationTime;

    @ManyToMany
    @JoinTable(
            name = "recipe_available_items",
            joinColumns = @JoinColumn(name = "recipe_id"),
            inverseJoinColumns = @JoinColumn(name = "food_item_id")
    )
    @Builder.Default
    private List<FoodItem> availableItems = new ArrayList<>();

    @ElementCollection
    @CollectionTable(
            name = "recipe_missing_items",
            joinColumns = @JoinColumn(name = "recipe_id")
    )
    @Column(name = "missing_item")
    @Builder.Default
    private List<String> missingItems = new ArrayList<>();

    /**
     * כמות נדרשת מכל מצרך במתכון (מפתח = שם המצרך, ערך = כמות).
     * משמש בעת סימון "הוכן" כדי לדעת כמה להוריד מהמלאי לכל מוצר.
     * מתמלא אוטומטית כשמתכון נוצר/נשמר מה-AI המקומי (Ollama).
     */
    @ElementCollection
    @CollectionTable(
            name = "recipe_ingredient_quantities",
            joinColumns = @JoinColumn(name = "recipe_id")
    )
    @MapKeyColumn(name = "ingredient_name")
    @Column(name = "quantity")
    @Builder.Default
    private Map<String, Double> ingredientQuantities = new HashMap<>();

    /**
     * יחידת המידה של כל מצרך (g, kg, ml, l, unit, box, package) - מפתח = שם המצרך.
     * טבלה חדשה; נוצרת אוטומטית ע"י Hibernate (ddl-auto=update).
     */
    @ElementCollection
    @CollectionTable(
            name = "recipe_ingredient_units",
            joinColumns = @JoinColumn(name = "recipe_id")
    )
    @MapKeyColumn(name = "ingredient_name")
    @Column(name = "unit_name")
    @Builder.Default
    private Map<String, String> ingredientUnits = new LinkedHashMap<>();

    /** האם השף סימן שהמתכון הוכן בפועל (מוריד מהמלאי פעם אחת בלבד). */
    @Column(columnDefinition = "boolean default false not null")
    @Builder.Default
    private boolean prepared = false;

    /** המטבח שהמתכון שמור אצלו (מתכוני הבסיס – BaseRecipe – משותפים לכל המטבחים) */
    @ManyToOne
    @JoinColumn(name = "kitchen_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    @ToString.Exclude
    private Kitchen kitchen;

    @Transient
    private int score;

    @Transient
    private double matchPercentage;

    /** מצב חי של כל מצרך מול המלאי הנוכחי (לא נשמר ב-DB). */
    @Transient
    @Builder.Default
    private List<RecipeIngredientView> ingredients = new ArrayList<>();

    /** מצרכים שנוספו לרשימת הקניות בעת השמירה (לא נשמר ב-DB). */
    @Transient
    @Builder.Default
    private List<String> shoppingAdded = new ArrayList<>();
}
