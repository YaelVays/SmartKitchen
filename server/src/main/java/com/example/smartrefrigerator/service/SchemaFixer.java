package com.example.smartrefrigerator.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * מרחיב את עמודות הטקסט של טבלת המתכונים במסד נתונים שנוצר לפני תכונת ה-AI.
 * (ברירת המחדל של Hibernate היא 255 תווים - קצר מדי להוראות הכנה.)
 * בטוח להרצה חוזרת, ותוצאת כל פעולה נכתבת ללוג.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class SchemaFixer implements ApplicationRunner {

    private final JdbcTemplate jdbc;

    @Override
    public void run(ApplicationArguments args) {
        String[] statements = {
                // מסד נתונים קיים עם מתכונים: Hibernate לא מצליח להוסיף עמודה NOT NULL בלי ברירת מחדל
                "ALTER TABLE RECIPE ADD COLUMN IF NOT EXISTS PREPARED BOOLEAN DEFAULT FALSE NOT NULL",
                "ALTER TABLE RECIPE ALTER COLUMN INSTRUCTIONS SET DATA TYPE VARCHAR(8000)",
                "ALTER TABLE RECIPE ALTER COLUMN DESCRIPTION SET DATA TYPE VARCHAR(2000)"
        };
        for (String sql : statements) {
            try {
                jdbc.execute(sql);
                log.info("SchemaFixer OK: {}", sql);
            } catch (Exception e) {
                log.warn("SchemaFixer נכשל: {} -> {}", sql, e.getMessage());
            }
        }
    }
}
