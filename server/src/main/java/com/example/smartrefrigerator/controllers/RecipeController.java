package com.example.smartrefrigerator.controllers;

import com.example.smartrefrigerator.entities.Recipe;
import com.example.smartrefrigerator.service.AiRecipeDTO;
import com.example.smartrefrigerator.service.AiRecipeRequestDTO;
import com.example.smartrefrigerator.service.OllamaService;
import com.example.smartrefrigerator.service.RecipeDTO;
import com.example.smartrefrigerator.service.RecipeKnowledgeService;
import com.example.smartrefrigerator.service.RecipeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recipes")
@RequiredArgsConstructor
public class RecipeController {

    private final RecipeService recipeService;
    private final OllamaService ollamaService;
    private final RecipeKnowledgeService knowledge;

    @PostMapping
    public Recipe createRecipe(@Valid @RequestBody RecipeDTO dto) {
        return recipeService.enrich(recipeService.createRecipe(dto));
    }

    @GetMapping("/{id}")
    public Recipe getRecipeById(@PathVariable Long id) {
        return recipeService.enrich(recipeService.getRecipeById(id));
    }

    /** כל המתכונים במאגר, כולל מצב חי של כל מצרך מול המלאי הנוכחי. */
    @GetMapping
    public List<Recipe> getAllRecipes() {
        List<Recipe> recipes = recipeService.getAllRecipes();
        recipeService.enrich(recipes);
        return recipes;
    }

    @PutMapping("/{id}")
    public Recipe updateRecipe(@PathVariable Long id, @RequestBody Recipe recipe) {
        return recipeService.enrich(recipeService.updateRecipe(id, recipe));
    }

    @DeleteMapping("/{id}")
    public void deleteRecipe(@PathVariable Long id) {
        recipeService.deleteRecipe(id);
    }

    /** חיפוש חופשי במאגר: שם מתכון, תיאור ושמות מצרכים. */
    @GetMapping("/search")
    public List<Recipe> searchByName(@RequestParam String name) {
        List<Recipe> recipes = recipeService.searchRecipes(name);
        recipeService.enrich(recipes);
        return recipes;
    }

    @GetMapping("/by-time")
    public List<Recipe> getByPreparationTime(@RequestParam int minutes) {
        List<Recipe> recipes = recipeService.getRecipesByMaxPreparationTime(minutes);
        recipeService.enrich(recipes);
        return recipes;
    }

    /**
     * בדיקת זמינות ה-AI המקומי (Ollama): האם רץ והאם המודל המוגדר מותקן.
     */
    @GetMapping("/ai/status")
    public Map<String, Object> aiStatus() {
        return ollamaService.status();
    }

    /**
     * מבקש מה-AI המקומי (Ollama) הצעת מתכון לפי בקשת השף ולפי מה שיש במקרר כרגע.
     * אם הבקשה אינה בקשת מתכון - recipeRequest=false והודעת הסבר.
     * לא נשמר ב-DB - מוחזרת טיוטה לאישור.
     */
    @PostMapping("/ai/suggest")
    public AiRecipeDTO suggestAiRecipe(@Valid @RequestBody AiRecipeRequestDTO requestDTO) {
        return recipeService.generateAiSuggestion(requestDTO);
    }

    /**
     * "אהבתי את המתכון" - שומר את הטיוטה שהתקבלה מה-AI לצמיתות,
     * והמצרכים החסרים מתווספים אוטומטית לרשימת הקניות.
     */
    @PostMapping("/ai/save")
    public Recipe saveAiRecipe(@Valid @RequestBody AiRecipeDTO dto) {
        return recipeService.saveAiRecipe(dto);
    }

    /**
     * סימון מתכון כ"הוכן" - מוריד מהמלאי את הכמות שנדרשה מכל מצרך.
     */
    @PostMapping("/{id}/prepare")
    public Recipe markPrepared(@PathVariable Long id) {
        return recipeService.markPrepared(id);
    }

    /** כמה מתכוני בסיס יש במאגר הידע (RAG). */
    @GetMapping("/base/count")
    public Map<String, Object> baseCount() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("count", knowledge.count());
        return result;
    }

    /** בדיקת החיפוש במאגר הידע ללא AI: מחזיר את 10 המתכונים המובילים לבקשה. */
    @GetMapping("/base/search")
    public List<Map<String, Object>> baseSearch(@RequestParam String q) {
        List<Map<String, Object>> out = new ArrayList<>();
        RecipeKnowledgeService.SearchResult result = knowledge.search(q, null);
        for (RecipeKnowledgeService.Candidate c : result.candidates) {
            if (out.size() >= 10) break;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("name", c.recipe.getName());
            row.put("category", c.recipe.getCategory());
            row.put("kosherType", c.recipe.getKosherType());
            row.put("score", c.textScore);
            out.add(row);
        }
        return out;
    }
}
