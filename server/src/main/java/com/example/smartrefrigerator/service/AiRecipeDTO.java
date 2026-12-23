package com.example.smartrefrigerator.service;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

/**
 * טיוטת מתכון שמקורה ב-AI המקומי (Ollama).
 *
 * זרימה:
 *  1. POST /api/recipes/ai/suggest  → השרת בונה טיוטה כזו ומחזיר ללקוח (לא נשמר עדיין).
 *     אם הבקשה אינה בקשה לאוכל: recipeRequest=false + message עם ההסבר (אין מתכון).
 *  2. אם השף "אהב" את המתכון:
 *     POST /api/recipes/ai/save עם הטיוטה → נשמר כ-Recipe לצמיתות,
 *     והמצרכים החסרים מתווספים אוטומטית לרשימת הקניות.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiRecipeDTO {

    /** false = השף ביקש משהו שהוא לא מתכון; ב-message יש הסבר ואין מתכון בתגובה. */
    @Builder.Default
    private boolean recipeRequest = true;

    /** הודעה ללקוח (בעיקר כשהבקשה אינה בקשת מתכון). */
    private String message;

    @NotBlank(message = "שם המתכון חובה")
    private String name;

    private String description;

    @NotBlank(message = "הוראות הכנה חובה")
    private String instructions;

    private int preparationTime;

    @NotNull
    @NotEmpty(message = "מתכון חייב לפחות מצרך אחד")
    @Builder.Default
    private List<AiRecipeIngredientDTO> ingredients = new ArrayList<>();

    /** מצרכים שחסרים במלאי (או שהכמות אינה מספיקה) - מחושב בשרת. */
    @Builder.Default
    private List<String> missingItems = new ArrayList<>();

    /** אחוז ההתאמה של המתכון למלאי הנוכחי - מחושב בשרת. */
    private double matchPercentage;

    /** "database" = מתכון אמיתי ממאגר המתכונים (RAG), "ai" = נוצר חופשי ע"י המודל. */
    private String source;

    private String category;

    /** חלבי / בשרי / פרווה */
    private String kosherType;

    /** הסבר קצר על הבחירה כשהושווה מתכון מהמאגר למתכון שנוצר ע"י ה-AI. */
    private String selectionNote;

    /** שינויים שבוצעו במתכון המקורי, למשל "חמאה ← מרגרינה". */
    @Builder.Default
    private List<String> adaptations = new ArrayList<>();
}
