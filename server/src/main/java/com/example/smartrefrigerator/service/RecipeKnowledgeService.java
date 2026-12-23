package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.BaseRecipe;
import com.example.smartrefrigerator.repositories.BaseRecipeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * מאגר הידע (RAG): חיפוש מתכון מתאים בתוך מאגר המתכונים ופעולות התאמה
 * (חלבי -> פרווה / טבעוני והחלפות מצרכים). לא פונה ל-AI - כל הלוגיקה כאן דטרמיניסטית.
 */
@Service
@RequiredArgsConstructor
public class RecipeKnowledgeService {

    private final BaseRecipeRepository repository;

    // ───────────── מבני נתונים ─────────────

    public static class Constraint {
        public boolean parve;
        public boolean vegan;
        public boolean dairy;
        public boolean meat;

        public boolean any() {
            return parve || vegan || dairy || meat;
        }

        public String label() {
            if (vegan) return "טבעוני";
            if (parve) return "פרווה";
            if (dairy) return "חלבי";
            if (meat) return "בשרי";
            return "";
        }
    }

    public static class Candidate {
        public final BaseRecipe recipe;
        public final double textScore;
        public final List<AiRecipeIngredientDTO> ingredients;

        Candidate(BaseRecipe recipe, double textScore, List<AiRecipeIngredientDTO> ingredients) {
            this.recipe = recipe;
            this.textScore = textScore;
            this.ingredients = ingredients;
        }
    }

    public static class SearchResult {
        /** בקשה כללית ("מה אפשר להכין") - אין נושא מסוים, מדרגים לפי המלאי */
        public boolean generic;
        /** המשתמש ביקש משהו מהיר/קל */
        public boolean quick;
        public List<Candidate> candidates = new ArrayList<>();
    }

    public static class Adapted {
        public String name;
        public String instructions;
        public String kosherType;
        public List<AiRecipeIngredientDTO> ingredients = new ArrayList<>();
        public List<String> notes = new ArrayList<>();
    }

    // ───────────── עזרים לטקסט עברי ─────────────

    private static final Pattern HEBREW_LETTER_AFTER = Pattern.compile("[\\u05D0-\\u05EA]");
    private static final String PREFIX_LETTERS = "הובלמשכ";

    private static final Set<String> STOPWORDS = new HashSet<>(Arrays.asList(
            "מתכון", "מתכונים", "תן", "לי", "תביא", "הצע", "רוצה", "אני", "משהו", "מה", "אפשר", "להכין", "לבשל",
            "בא", "עם", "בלי", "של", "על", "את", "או", "גם", "יש", "הכי", "ממש", "קצת", "ארוחת", "ארוחה",
            "ערב", "צהריים", "יום", "הולדת", "חג", "שבת", "לילדים", "לנצל", "מוצרים", "שעומדים", "לפוג",
            "שיש", "במקרר", "מהמקרר", "בבקשה", "טעים", "טעימה", "אותי", "לנו", "אחר", "שונה", "הקודמים",
            "מהירה", "מהיר", "קל", "קלה", "פשוט", "פשוטה", "זה", "זאת", "אחד", "מנה", "לארוחה"));

    private static final Set<String> QUICK_WORDS = new HashSet<>(Arrays.asList(
            "מהירה", "מהיר", "קל", "קלה", "פשוט", "פשוטה"));

    private static final Set<String> CONSTRAINT_WORDS = new HashSet<>(Arrays.asList(
            "פרווה", "פרוה", "טבעוני", "טבעונית", "חלבי", "חלבית", "בשרי", "בשרית"));

    static String searchStem(String token) {
        if (token.equals("בוקר")) {
            return token; // כדי שלא יתבלבל עם "בקר" (בשר בקר)
        }
        String s = token;
        if (s.length() > 3 && (s.endsWith("ים") || s.endsWith("ות"))) {
            s = s.substring(0, s.length() - 2);
        } else if (s.length() > 3 && (s.endsWith("ה") || s.endsWith("י") || s.endsWith("ת"))) {
            s = s.substring(0, s.length() - 1);
        }
        return s.replace("י", "").replace("ו", "");
    }

    private static Set<String> variants(String token) {
        Set<String> v = new HashSet<>();
        String a = searchStem(token);
        if (a.length() >= 2) v.add(a);
        if (token.length() > 3 && !token.equals("בוקר") && PREFIX_LETTERS.indexOf(token.charAt(0)) >= 0) {
            String b = searchStem(token.substring(1));
            if (b.length() >= 2) v.add(b);
        }
        return v;
    }

    private static Set<String> stemsOf(String text) {
        Set<String> out = new HashSet<>();
        if (text == null) return out;
        for (String t : RecipeService.normName(text).split(" ")) {
            if (t.length() >= 2) out.addAll(variants(t));
        }
        return out;
    }

    private static Set<String> tokensOf(String text) {
        Set<String> out = new HashSet<>();
        if (text == null) return out;
        for (String t : RecipeService.normName(text).split(" ")) {
            if (!t.isEmpty()) out.add(t);
        }
        return out;
    }

    private static boolean isStopword(String token) {
        if (STOPWORDS.contains(token) || CONSTRAINT_WORDS.contains(token)) return true;
        return token.length() > 3 && PREFIX_LETTERS.indexOf(token.charAt(0)) >= 0
                && (STOPWORDS.contains(token.substring(1)));
    }

    /** מוריד סיומות בסוגריים כמו " (פרווה)" כדי להשוות שמות מתכונים. */
    static String baseName(String name) {
        if (name == null) return "";
        return RecipeService.normName(name.replaceAll("\\(.*?\\)", ""));
    }

    // ───────────── חיפוש ─────────────

    public Constraint parseConstraint(String request) {
        Constraint c = new Constraint();
        Set<String> tokens = tokensOf(request);
        for (String t : tokens) {
            if (t.equals("פרווה") || t.equals("פרוה")) c.parve = true;
            if (t.startsWith("טבעונ")) c.vegan = true;
            if (t.equals("חלבי") || t.equals("חלבית")) c.dairy = true;
            if (t.equals("בשרי") || t.equals("בשרית")) c.meat = true;
        }
        return c;
    }

    public long count() {
        return repository.count();
    }

    /** כל הקטגוריות הקיימות במאגר (עבור הבנת הבקשה ע"י ה-AI). */
    public List<String> categories() {
        Set<String> out = new java.util.LinkedHashSet<>();
        for (BaseRecipe r : repository.findAll()) {
            if (r.getCategory() != null && !r.getCategory().isBlank()) out.add(r.getCategory());
        }
        return new ArrayList<>(out);
    }

    public SearchResult search(String request, Collection<String> excludeNames) {
        return search(request, excludeNames, null, null);
    }

    /**
     * חיפוש במאגר (שם, קטגוריה, תגיות, מצרכים).
     * extraKeywords / aiCategories: הרחבה סמנטית שה-AI הפיק מהבקשה (למשל "משהו מתוק" -> עוגה, קינוח).
     */
    public SearchResult search(String request, Collection<String> excludeNames,
                               Collection<String> extraKeywords, Collection<String> aiCategories) {
        SearchResult result = new SearchResult();

        List<Set<String>> extraVariants = new ArrayList<>();
        List<String> extraTokens = new ArrayList<>();
        if (extraKeywords != null) {
            for (String kw : extraKeywords) {
                for (String t : RecipeService.normName(kw).split(" ")) {
                    if (t.length() >= 2 && !isStopword(t)) {
                        extraTokens.add(t);
                        extraVariants.add(variants(t));
                    }
                }
            }
        }
        Set<String> aiCategoryStems = new HashSet<>();
        if (aiCategories != null) {
            for (String c : aiCategories) aiCategoryStems.addAll(stemsOf(c));
        }

        List<Set<String>> queryVariants = new ArrayList<>();
        List<String> queryTokens = new ArrayList<>();
        for (String t : RecipeService.normName(request).split(" ")) {
            if (t.length() < 2) continue;
            if (QUICK_WORDS.contains(t)) result.quick = true;
            if (isStopword(t)) continue;
            queryTokens.add(t);
            queryVariants.add(variants(t));
        }
        result.generic = queryTokens.isEmpty() && extraTokens.isEmpty() && aiCategoryStems.isEmpty();

        Set<String> excluded = new HashSet<>();
        if (excludeNames != null) {
            for (String e : excludeNames) {
                if (e != null && !e.isBlank()) excluded.add(baseName(e));
            }
        }

        for (BaseRecipe r : repository.findAll()) {
            if (excluded.contains(baseName(r.getName()))) continue;

            double score = 0;
            if (!result.generic) {
                Set<String> nameStems = stemsOf(r.getName());
                Set<String> nameTokens = tokensOf(r.getName());
                Set<String> metaStems = stemsOf((r.getCategory() == null ? "" : r.getCategory()) + " "
                        + (r.getTags() == null ? "" : r.getTags()));
                Set<String> ingStems = stemsOf(r.getIngredientsText() == null ? "" : r.getIngredientsText()
                        .replaceAll("[0-9.]+|\\b(g|kg|ml|l|unit)\\b", " "));

                for (int i = 0; i < queryTokens.size(); i++) {
                    Set<String> q = queryVariants.get(i);
                    if (nameTokens.contains(queryTokens.get(i))) {
                        score += 7;
                    } else if (!Collections.disjoint(q, nameStems)) {
                        score += 3.5;
                    } else if (!Collections.disjoint(q, metaStems)) {
                        score += 3;
                    } else if (!Collections.disjoint(q, ingStems)) {
                        score += 1.5;
                    }
                }
                // הרחבה סמנטית של ה-AI (משקל נמוך יותר ממילים שהמשתמש כתב בעצמו)
                for (int i = 0; i < extraTokens.size(); i++) {
                    Set<String> q = extraVariants.get(i);
                    if (nameTokens.contains(extraTokens.get(i))) {
                        score += 4.2;
                    } else if (!Collections.disjoint(q, nameStems)) {
                        score += 2.1;
                    } else if (!Collections.disjoint(q, metaStems)) {
                        score += 1.8;
                    } else if (!Collections.disjoint(q, ingStems)) {
                        score += 0.9;
                    }
                }
                if (!aiCategoryStems.isEmpty()
                        && !Collections.disjoint(aiCategoryStems, stemsOf(r.getCategory()))) {
                    score += 4;
                }
                if (score < 3) continue;
            }
            result.candidates.add(new Candidate(r, score, parseIngredients(r.getIngredientsText())));
        }

        result.candidates.sort((a, b) -> {
            int cmp = Double.compare(b.textScore, a.textScore);
            return cmp != 0 ? cmp : Integer.compare(a.recipe.getPreparationTime(), b.recipe.getPreparationTime());
        });
        return result;
    }

    /** "קמח 250 g; ביצים 3 unit" -> רשימת מצרכים. */
    public static List<AiRecipeIngredientDTO> parseIngredients(String text) {
        List<AiRecipeIngredientDTO> list = new ArrayList<>();
        if (text == null) return list;
        for (String part : text.split(";")) {
            String[] t = part.trim().split("\\s+");
            if (t.length < 3) continue;
            double qty;
            try {
                qty = Double.parseDouble(t[t.length - 2].replace(',', '.'));
            } catch (NumberFormatException e) {
                continue;
            }
            StringBuilder name = new StringBuilder();
            for (int i = 0; i < t.length - 2; i++) {
                if (i > 0) name.append(' ');
                name.append(t[i]);
            }
            AiRecipeIngredientDTO ing = new AiRecipeIngredientDTO();
            ing.setName(name.toString());
            ing.setQuantity(qty);
            ing.setUnit(RecipeService.normalizeUnit(t[t.length - 1]));
            list.add(ing);
        }
        return list;
    }

    // ───────────── התאמה לכשרות / טבעוני ─────────────

    private static class Rule {
        final Pattern pattern;
        final String replacement; // null = לא חלבי, "" = חלבי שאי אפשר להחליף
        final String instructionWord;

        Rule(String regex, String replacement, String instructionWord) {
            this.pattern = Pattern.compile(regex);
            this.replacement = replacement;
            this.instructionWord = instructionWord;
        }
    }

    private static final List<Rule> DAIRY_RULES = Arrays.asList(
            new Rule("חלב (קוקוס|סויה|שקדים|שיבולת)|משקה|שמנת צמחית|שמנת קוקוס", null, null),
            new Rule("שוקולד חלב", "שוקולד מריר", "שוקולד חלב"),
            new Rule("גבינ|קוטג|לבנה|ריקוטה|מסקרפונה|פרמזן|מוצרלה|פטה|בולגרית", "", null),
            new Rule("שמנת חמוצה", "יוגורט סויה", "שמנת חמוצה"),
            new Rule("שמנת", "שמנת צמחית", "שמנת"),
            new Rule("חמאה", "מרגרינה", "חמאה"),
            new Rule("יוגורט", "יוגורט סויה", "יוגורט"),
            new Rule("(^| )חלב( |$)", "משקה סויה", "חלב")
    );

    private static final Pattern NOT_VEGAN =
            Pattern.compile("ביצ|דבש|ג ?לטין|דג|סלמון|טונה|בשר|עוף|בייקון|כבד|שניצל");

    /**
     * מתאים מתכון לדרישה (פרווה/טבעוני/חלבי/בשרי). מחזיר null אם אי אפשר להתאים (המתכון לא מתאים כלל).
     */
    public Adapted adapt(BaseRecipe recipe, List<AiRecipeIngredientDTO> baseIngredients, Constraint c) {
        Adapted a = new Adapted();
        a.name = recipe.getName();
        a.instructions = recipe.getInstructions();
        a.kosherType = recipe.getKosherType();
        for (AiRecipeIngredientDTO ing : baseIngredients) {
            AiRecipeIngredientDTO copy = new AiRecipeIngredientDTO();
            copy.setName(ing.getName());
            copy.setQuantity(ing.getQuantity());
            copy.setUnit(ing.getUnit());
            a.ingredients.add(copy);
        }

        String kosher = recipe.getKosherType() == null ? "" : recipe.getKosherType();
        boolean veganTag = recipe.getTags() != null && recipe.getTags().contains("טבעוני");

        if (c.meat && kosher.equals("חלבי")) return null;
        if (c.dairy && kosher.equals("בשרי")) return null;

        if (c.parve || c.vegan) {
            if (kosher.equals("בשרי")) return null;
            if (kosher.equals("חלבי")) {
                Set<String> done = new HashSet<>();
                for (AiRecipeIngredientDTO ing : a.ingredients) {
                    String norm = RecipeService.normName(ing.getName());
                    for (Rule rule : DAIRY_RULES) {
                        if (!rule.pattern.matcher(norm).find()) continue;
                        if (rule.replacement == null) break;          // לא חלבי
                        if (rule.replacement.isEmpty()) return null;  // גבינה וכד' - אי אפשר להפוך לפרווה
                        String before = ing.getName();
                        ing.setName(rule.replacement);
                        if (done.add(rule.instructionWord)) {
                            a.instructions = replaceWord(a.instructions, rule.instructionWord, rule.replacement);
                        }
                        a.notes.add(before + " ← " + rule.replacement);
                        break;
                    }
                }
                a.kosherType = "פרווה";
                if (!a.notes.isEmpty()) {
                    a.name = a.name + " (" + (c.vegan ? "טבעוני" : "פרווה") + ")";
                }
            }
            if (c.vegan && !veganTag) {
                for (AiRecipeIngredientDTO ing : a.ingredients) {
                    if (NOT_VEGAN.matcher(RecipeService.normName(ing.getName())).find()) return null;
                }
            }
        }
        return a;
    }

    /** מחליף מצרך לפי הצעת ה-AI (רק אם המצרך קיים במתכון והתחליף תקין). */
    public boolean applySubstitution(Adapted a, String from, String to) {
        if (from == null || to == null) return false;
        String f = RecipeService.normName(from);
        String t = to.trim();
        if (f.isEmpty() || t.length() < 2 || t.length() > 40) return false;
        if (Pattern.compile("[A-Za-z]{3,}").matcher(t).find()) return false;
        if (RecipeService.normName(t).equals(f)) return false;

        for (AiRecipeIngredientDTO ing : a.ingredients) {
            String n = RecipeService.normName(ing.getName());
            if (n.equals(f) || n.contains(f) || f.contains(n)) {
                String before = ing.getName();
                ing.setName(t);
                a.instructions = replaceWord(a.instructions, before, t);
                a.notes.add(before + " ← " + t);
                return true;
            }
        }
        return false;
    }

    /** מחליף מילה בהוראות, כולל צורות עם תחילית (ה/ב/ל...). */
    static String replaceWord(String text, String word, String replacement) {
        if (text == null || word == null || word.isBlank()) return text;
        Pattern p = Pattern.compile("(?<![\\u05D0-\\u05EA])([הובלמשכ]{0,2})" + Pattern.quote(word)
                + "(?![\\u05D0-\\u05EA])");
        Matcher m = p.matcher(text);
        return m.replaceAll(mr -> Matcher.quoteReplacement(mr.group(1) + replacement));
    }
}
