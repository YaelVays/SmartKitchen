package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.BaseRecipe;
import com.example.smartrefrigerator.repositories.BaseRecipeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * טוען את מאגר המתכונים (src/main/resources/recipes-seed.txt) ל-DB בעליית השרת.
 * מוסיף רק מתכונים שעדיין לא קיימים (לפי שם), כך שאפשר להוסיף מתכונים לקובץ בכל שלב.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BaseRecipeSeeder implements ApplicationRunner {

    private final BaseRecipeRepository repository;

    @Override
    public void run(ApplicationArguments args) {
        try (InputStream in = getClass().getResourceAsStream("/recipes-seed.txt")) {
            if (in == null) {
                log.warn("recipes-seed.txt לא נמצא - מאגר המתכונים לא נטען");
                return;
            }
            String text = new String(in.readAllBytes(), StandardCharsets.UTF_8);

            Set<String> existing = new HashSet<>();
            for (BaseRecipe r : repository.findAll()) {
                existing.add(r.getName());
            }

            List<BaseRecipe> toSave = new ArrayList<>();
            String header = null;
            String ingredients = null;
            StringBuilder steps = new StringBuilder();

            for (String rawLine : (text + "\n## END").split("\\r?\\n")) {
                String line = rawLine.trim();
                if (line.startsWith("## ")) {
                    BaseRecipe parsed = build(header, ingredients, steps.toString());
                    if (parsed != null && !existing.contains(parsed.getName())) {
                        toSave.add(parsed);
                        existing.add(parsed.getName());
                    }
                    header = line.substring(3).trim();
                    ingredients = null;
                    steps = new StringBuilder();
                } else if (header == null || line.isEmpty() || line.startsWith("//")) {
                    continue;
                } else if (ingredients == null) {
                    ingredients = line;
                } else {
                    if (steps.length() > 0) {
                        steps.append('\n');
                    }
                    steps.append(line);
                }
            }

            if (!toSave.isEmpty()) {
                repository.saveAll(toSave);
            }
            log.info("מאגר המתכונים: נוספו {} מתכונים, סה\"כ במאגר: {}", toSave.size(), repository.count());
        } catch (Exception e) {
            log.error("שגיאה בטעינת מאגר המתכונים", e);
        }
    }

    private BaseRecipe build(String header, String ingredients, String steps) {
        if (header == null || ingredients == null || steps.isEmpty()) {
            return null;
        }
        String[] parts = header.split("\\|");
        if (parts.length < 4) {
            return null;
        }
        BaseRecipe r = new BaseRecipe();
        r.setName(parts[0].trim());
        r.setCategory(parts[1].trim());
        r.setKosherType(parts[2].trim());
        try {
            r.setPreparationTime(Integer.parseInt(parts[3].trim()));
        } catch (NumberFormatException e) {
            r.setPreparationTime(30);
        }
        r.setTags(parts.length > 4 ? parts[4].trim() : "");
        r.setIngredientsText(ingredients);
        r.setInstructions(steps);
        return r;
    }
}
