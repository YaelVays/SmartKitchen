package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.exceptions.BadRequestException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.ConnectException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * תקשורת עם Ollama המקומי (https://ollama.com) להפקת מתכונים על בסיס AI.
 *
 * לא נוספת אף ספרייה חדשה לפרויקט:
 *  - java.net.http.HttpClient – מובנה ב-JDK.
 *  - Jackson ObjectMapper – כבר קיים בפרויקט.
 *
 * דורש ש-Ollama יהיה מותקן ופעיל מקומית (ollama serve) עם מודל מותקן.
 * הגדרות ב-application.properties: ollama.base-url, ollama.model, ollama.timeout-seconds
 */
@Slf4j
@Service
public class OllamaService {

    @Value("${ollama.base-url:http://localhost:11434}")
    private String baseUrl;

    @Value("${ollama.model:llama3}")
    private String model;

    @Value("${ollama.timeout-seconds:240}")
    private int timeoutSeconds;

    /** נמוך = מתכונים עקביים ופחות "המצאות" (ברירת מחדל 0.3) */
    @Value("${ollama.temperature:0.3}")
    private double temperature;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    /**
     * שולח prompt ל-Ollama (endpoint /api/generate, format=json) ומחזיר
     * את תוכן ה-JSON הגולמי שהמודל הפיק (כמחרוזת, מוכן ל-parsing נוסף).
     */
    public String generateJson(String prompt) {
        return generateJson(prompt, timeoutSeconds, 1500);
    }

    /**
     * כמו generateJson, עם הגבלת זמן ומספר טוקנים מקסימלי (מונע לולאות אינסופיות של המודל).
     */
    public String generateJson(String prompt, int timeoutSecs, int maxTokens) {
        try {
            OllamaRequest body = new OllamaRequest();
            body.model = model;
            body.prompt = prompt;
            body.stream = false;
            body.format = "json";
            body.keep_alive = "15m";
            Map<String, Object> options = new LinkedHashMap<>();
            options.put("temperature", temperature);
            options.put("top_p", 0.85);
            options.put("num_predict", maxTokens);
            options.put("repeat_penalty", 1.15);
            options.put("num_ctx", 4096);
            body.options = options;

            String requestJson = objectMapper.writeValueAsString(body);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/api/generate"))
                    .timeout(Duration.ofSeconds(Math.min(timeoutSecs, timeoutSeconds)))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 404) {
                throw new BadRequestException(
                        "המודל '" + model + "' לא מותקן ב-Ollama. התקן אותו בטרמינל: ollama pull " + model);
            }
            if (response.statusCode() != 200) {
                throw new BadRequestException(
                        "Ollama החזיר שגיאה (קוד " + response.statusCode() + "). " +
                                "ודא שהשירות פעיל ושהמודל '" + model + "' מותקן (ollama pull " + model + ").");
            }

            JsonNode root = objectMapper.readTree(response.body());
            String content = root.path("response").asText(null);

            if (content == null || content.isBlank()) {
                throw new BadRequestException("לא התקבלה תשובה תקינה מה-AI המקומי.");
            }

            return stripMarkdownFences(content);

        } catch (ConnectException e) {
            throw new BadRequestException(
                    "לא ניתן להתחבר ל-Ollama המקומי בכתובת " + baseUrl +
                            ". ודא ש-Ollama מותקן ופעיל (בטרמינל: ollama serve).");
        } catch (HttpTimeoutException e) {
            throw new BadRequestException(
                    "ה-AI המקומי לא הספיק להשיב בזמן. בפעם הראשונה טעינת המודל יכולה לקחת זמן - נסה שוב בעוד רגע.");
        } catch (BadRequestException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("הבקשה ל-AI הופסקה. נסה שוב.");
        } catch (Exception e) {
            log.error("שגיאה בתקשורת עם Ollama", e);
            throw new BadRequestException("שגיאה בתקשורת עם ה-AI המקומי: " + e.getMessage());
        }
    }

    /**
     * בדיקת זמינות: האם Ollama רץ והאם המודל המוגדר מותקן.
     * לא זורק חריגות - תמיד מחזיר מפה עם available / modelInstalled / message.
     */
    public Map<String, Object> status() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("baseUrl", baseUrl);
        result.put("model", model);
        result.put("available", false);
        result.put("modelInstalled", false);
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/api/tags"))
                    .timeout(Duration.ofSeconds(4))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                result.put("message", "Ollama החזיר קוד " + response.statusCode());
                return result;
            }
            result.put("available", true);

            List<String> names = new ArrayList<>();
            boolean installed = false;
            for (JsonNode m : objectMapper.readTree(response.body()).path("models")) {
                String n = m.path("name").asText("");
                if (n.isEmpty()) {
                    continue;
                }
                names.add(n);
                if (n.equals(model) || n.startsWith(model + ":")) {
                    installed = true;
                }
            }
            result.put("installedModels", names);
            result.put("modelInstalled", installed);
            result.put("message", installed
                    ? "ה-AI המקומי מוכן"
                    : "המודל '" + model + "' לא מותקן. הרץ בטרמינל: ollama pull " + model);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            result.put("message", "הבדיקה הופסקה");
        } catch (Exception e) {
            result.put("message", "Ollama לא פעיל. הרץ בטרמינל: ollama serve");
        }
        return result;
    }

    /** מסיר גדרות ```json``` אם המודל עטף את ה-JSON ב-Markdown בטעות. */
    private String stripMarkdownFences(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            trimmed = trimmed.replaceFirst("^```[a-zA-Z]*", "");
            int lastFence = trimmed.lastIndexOf("```");
            if (lastFence >= 0) {
                trimmed = trimmed.substring(0, lastFence);
            }
        }
        return trimmed.trim();
    }

    /** גוף הבקשה ל-Ollama /api/generate. POJO פשוט כדי להבטיח סריאליזציה תקינה ע"י Jackson. */
    private static class OllamaRequest {
        public String model;
        public String prompt;
        public boolean stream;
        public String format;
        public String keep_alive;
        public Map<String, Object> options;
    }
}
