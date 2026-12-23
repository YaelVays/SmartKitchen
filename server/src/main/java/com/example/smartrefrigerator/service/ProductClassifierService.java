package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Category;
import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.ProductClassification;
import com.example.smartrefrigerator.entities.StorageType;
import com.example.smartrefrigerator.repositories.ProductClassificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * מילון הסיווג של המטבח: שם מוצר -> קטגוריה, מקום אחסון וימי חיי מדף.
 *
 * איך זה עובד:
 *  1. המילון מוחזק בזיכרון בטבלאות גיבוב (HashMap) – חיפוש מיידי לפי שם.
 *  2. הוא נשמר גם בטבלת PRODUCT_CLASSIFICATION, ונטען ממנה בעליית השרת.
 *  3. בהפעלה הראשונה נזרע מילון התחלתי בעברית (ראו seedDefaults למטה).
 *  4. מוצר שאינו במילון אינו מסווג אוטומטית – המשתמש מסווג אותו ידנית,
 *     והסיווג נלמד (learn) ונשמר לפעמים הבאות.
 *
 * שתי שכבות:
 *  • המילון המשותף   – המילון ההתחלתי, זהה לכל המטבחים (רשומות בלי מטבח).
 *  • המילון של המטבח – מה שמטבח מסוים למד או שינה. הוא גובר על המשותף, ורק אצלו.
 *    כך מטבח אחד אינו משנה למטבח אחר את מקום האחסון של מוצר.
 *
 * אין כאן פנייה ל-AI – הכול דטרמיניסטי.
 */
@Slf4j
@Service
@Order(10) // נטען לפני DemoDataSeeder (@Order(20)), שמסווג את נתוני ההדגמה לפי המילון
@RequiredArgsConstructor
public class ProductClassifierService implements ApplicationRunner {

    /** מוצר שעובר למקפיא מחזיק מעמד הרבה יותר, בלי קשר לסוג המוצר */
    private static final int FROZEN_SHELF_LIFE_DAYS = 90;

    private final ProductClassificationRepository repository;

    /**
     * המילון המשותף: שם מנורמל -> רשומת סיווג.
     * ConcurrentHashMap הוא HashMap שבטוח לשימוש מכמה בקשות במקביל.
     */
    private final Map<String, ProductClassification> sharedDictionary = new ConcurrentHashMap<>();

    /** המילון של כל מטבח: מזהה מטבח -> (שם מנורמל -> רשומת סיווג שהמטבח למד). */
    private final Map<Long, Map<String, ProductClassification>> kitchenDictionaries = new ConcurrentHashMap<>();

    /** תוצאת סיווג. exact=false פירושו התאמה חלקית (למשל לפי המילה הראשונה או צורת רבים). */
    public record Match(Category category, StorageType storageType, int shelfLifeDays, boolean exact) {
        /** תאריך תפוגה ברירת מחדל: היום + ימי חיי המדף */
        public LocalDate defaultExpiryDate() {
            return LocalDate.now().plusDays(shelfLifeDays);
        }
    }

    // ───────────── טעינה בעליית השרת ─────────────

    @Override
    public void run(ApplicationArguments args) {
        int learned = 0;
        for (ProductClassification pc : repository.findAll()) {
            if (pc.getKitchen() == null) {
                sharedDictionary.put(pc.getName(), pc);
            } else {
                kitchenDictionary(pc.getKitchen()).put(pc.getName(), pc);
                learned++;
            }
        }
        int loaded = sharedDictionary.size();

        // זורעים למילון המשותף רק שמות שעדיין לא קיימים בו
        List<ProductClassification> missing = new ArrayList<>();
        for (ProductClassification seed : seedDefaults()) {
            if (!sharedDictionary.containsKey(seed.getName())) {
                missing.add(seed);
                sharedDictionary.put(seed.getName(), seed);
            }
        }
        if (!missing.isEmpty()) {
            for (ProductClassification saved : repository.saveAll(missing)) {
                sharedDictionary.put(saved.getName(), saved);
            }
        }
        log.info("מילון הסיווג נטען: {} רשומות משותפות ({} נוספו מהמילון ההתחלתי), {} רשומות שנלמדו במטבחים",
                loaded + missing.size(), missing.size(), learned);
    }

    private Map<String, ProductClassification> kitchenDictionary(Kitchen kitchen) {
        return kitchenDictionaries.computeIfAbsent(kitchen.getId(), id -> new ConcurrentHashMap<>());
    }

    /** חיפוש מפתח: קודם במילון של המטבח, ואם אין – במילון המשותף. */
    private ProductClassification lookup(Kitchen kitchen, String key) {
        if (kitchen != null && kitchen.getId() != null) {
            Map<String, ProductClassification> own = kitchenDictionaries.get(kitchen.getId());
            if (own != null) {
                ProductClassification pc = own.get(key);
                if (pc != null) {
                    return pc;
                }
            }
        }
        return sharedDictionary.get(key);
    }

    // ───────────── חיפוש ─────────────

    /**
     * מסווג מוצר לפי שמו, עבור מטבח מסוים (מה שהמטבח למד גובר על המילון המשותף).
     * סדר החיפוש:
     *  1. התאמה מדויקת לשם המלא.
     *  2. התאמה חלקית: מקצרים את השם מילה-מילה מהסוף ("חלב 3% תנובה" -> "חלב 3%" -> "חלב"),
     *     ובכל שלב מנסים גם צורת יחיד ("עגבניות" -> "עגבניה").
     *  3. אם בשם מופיעה המילה "קפוא/קפואה/קפואים" – מקום האחסון הוא מקפיא.
     *
     * @return ריק אם המוצר אינו מוכר – ואז נדרש סיווג ידני.
     */
    public Optional<Match> classify(Kitchen kitchen, String rawName) {
        String name = normalize(rawName);
        if (name.isEmpty()) {
            return Optional.empty();
        }

        ProductClassification exact = lookup(kitchen, name);
        if (exact != null) {
            return Optional.of(new Match(exact.getCategory(), exact.getStorageType(), exact.getShelfLifeDays(), true));
        }

        List<String> words = new ArrayList<>(Arrays.asList(name.split(" ")));
        boolean frozenWord = words.removeIf(w -> w.startsWith("קפוא"));

        for (int len = words.size(); len >= 1; len--) {
            String candidate = String.join(" ", words.subList(0, len));
            for (String variant : variants(candidate)) {
                ProductClassification pc = lookup(kitchen, variant);
                if (pc != null) {
                    if (frozenWord && pc.getStorageType() != StorageType.FROZEN) {
                        return Optional.of(new Match(pc.getCategory(), StorageType.FROZEN, FROZEN_SHELF_LIFE_DAYS, false));
                    }
                    return Optional.of(new Match(pc.getCategory(), pc.getStorageType(), pc.getShelfLifeDays(), false));
                }
            }
        }
        return Optional.empty();
    }

    // ───────────── למידה ─────────────

    /**
     * שומר במילון של המטבח סיווג שהוגדר ידנית (מוצר חדש, או מוצר מוכר שהמשתמש שינה את סיווגו).
     * אם המטבח כבר למד את השם הזה – הרשומה שלו מתעדכנת. המילון המשותף אינו משתנה.
     *
     * @param shelfLifeDays ימי חיי מדף; null או ערך לא חיובי -> ברירת מחדל לפי קטגוריה ומקום אחסון
     */
    public synchronized ProductClassification learn(Kitchen kitchen, String rawName, Category category,
                                                    StorageType storageType, Integer shelfLifeDays) {
        String name = normalize(rawName);
        if (kitchen == null || name.isEmpty() || category == null || storageType == null) {
            throw new IllegalArgumentException("מטבח, שם, קטגוריה ומקום אחסון הם חובה לשמירת סיווג");
        }
        int days = (shelfLifeDays != null && shelfLifeDays > 0)
                ? shelfLifeDays
                : defaultShelfLifeDays(category, storageType);

        ProductClassification pc = repository.findByNameAndKitchen(name, kitchen)
                .orElseGet(() -> ProductClassification.builder().name(name).kitchen(kitchen).build());
        pc.setCategory(category);
        pc.setStorageType(storageType);
        pc.setShelfLifeDays(days);

        ProductClassification saved = repository.save(pc);
        kitchenDictionary(kitchen).put(name, saved);
        return saved;
    }

    /**
     * ימי חיי מדף ברירת מחדל למוצר שאין לו ערך משלו במילון.
     * משמש כהצעה ראשונית כשמסווגים ידנית מוצר חדש.
     */
    public int defaultShelfLifeDays(Category category, StorageType storageType) {
        if (storageType == StorageType.FROZEN) {
            return FROZEN_SHELF_LIFE_DAYS;
        }
        Category c = category != null ? category : Category.OTHER;
        if (storageType == StorageType.CABINET) {
            return switch (c) {
                case BAKERY -> 4;
                case FRUITS, VEGETABLES -> 7;
                case DAIRY -> 90;          // מוצר חלב שנשמר בארון הוא מוצר עמיד
                case MEAT, DRINKS, OTHER -> 180;
            };
        }
        // מקרר
        return switch (c) {
            case MEAT -> 3;
            case BAKERY -> 5;
            case DAIRY, FRUITS, VEGETABLES -> 7;
            case DRINKS, OTHER -> 14;
        };
    }

    // ───────────── נרמול שמות ─────────────

    /**
     * מביא שם מוצר לצורה אחידה, כדי ש"עגבנייה ", "עגבניה" ו"עַגְבָנִיָּה" יהיו אותו מפתח:
     * אותיות קטנות, בלי ניקוד, בלי גרש/גרשיים, בלי סימני פיסוק, רווח יחיד בין מילים,
     * וכתיב מלא/חסר מאוחד (יי -> י, וו -> ו).
     */
    public static String normalize(String raw) {
        if (raw == null) {
            return "";
        }
        String s = raw.toLowerCase(Locale.ROOT);
        s = s.replaceAll("[\\u0591-\\u05C7]", "");        // ניקוד וטעמים
        s = s.replaceAll("['\"`\\u05F3\\u05F4]", "");     // גרש וגרשיים (צ'יפס -> ציפס)
        s = s.replaceAll("[.,;:!?()\\[\\]/\\\\_\\-]", " "); // סימני פיסוק -> רווח
        s = s.replaceAll("י{2,}", "י").replaceAll("ו{2,}", "ו");
        return s.replaceAll("\\s+", " ").trim();
    }

    /** השם עצמו ואחריו צורות יחיד אפשריות שלו (לפי סיומת המילה האחרונה). */
    private static Set<String> variants(String name) {
        Set<String> result = new LinkedHashSet<>();
        result.add(name);
        if (name.length() >= 4) {
            String stem = name.substring(0, name.length() - 2);
            if (name.endsWith("ים")) {            // מלפפונים -> מלפפון
                result.add(withFinalLetter(stem));
            } else if (name.endsWith("ות")) {     // בננות -> בננה, עגבניות -> עגבניה
                result.add(stem + "ה");
                result.add(withFinalLetter(stem));
            }
        }
        return result;
    }

    /** מחליף אות אחרונה לצורתה הסופית (מלפפונ -> מלפפון). */
    private static String withFinalLetter(String word) {
        if (word.isEmpty()) {
            return word;
        }
        char last = word.charAt(word.length() - 1);
        char fin = switch (last) {
            case 'כ' -> 'ך';
            case 'מ' -> 'ם';
            case 'נ' -> 'ן';
            case 'פ' -> 'ף';
            case 'צ' -> 'ץ';
            default -> last;
        };
        return word.substring(0, word.length() - 1) + fin;
    }

    // ───────────── המילון ההתחלתי ─────────────
    //
    // כל שורה: קטגוריה, מקום אחסון, ימי חיי מדף, ואחריהם שם המוצר (אפשר כמה שמות נרדפים).
    // כדי להוסיף או לשנות מוצר במילון ההתחלתי – עורכים כאן בלבד.
    // (שינוי של שורה קיימת לא ידרוס רשומה שכבר נשמרה במסד הנתונים.)

    private static List<ProductClassification> seedDefaults() {
        List<ProductClassification> list = new ArrayList<>();
        final StorageType FRIDGE = StorageType.REFRIGERATED;
        final StorageType FREEZER = StorageType.FROZEN;
        final StorageType CABINET = StorageType.CABINET;

        // ── מוצרי חלב ──
        add(list, Category.DAIRY, FRIDGE, 7, "חלב", "שוקו");
        add(list, Category.DAIRY, CABINET, 120, "חלב עמיד");
        add(list, Category.DAIRY, FRIDGE, 14, "יוגורט", "לבן", "מעדן", "גבינה", "גבינה לבנה", "שמנת", "שמנת מתוקה");
        add(list, Category.DAIRY, FRIDGE, 10, "קוטג'", "ריקוטה");
        add(list, Category.DAIRY, FRIDGE, 21, "שמנת חמוצה", "גבינת שמנת", "מוצרלה");
        add(list, Category.DAIRY, FRIDGE, 30, "גבינה צהובה", "גבינה בולגרית", "בולגרית", "פטה", "פרמזן");
        add(list, Category.DAIRY, FRIDGE, 60, "חמאה", "מרגרינה");

        // ── ירקות ──
        add(list, Category.VEGETABLES, FRIDGE, 7, "עגבניה", "מלפפון", "חסה", "כרובית", "ברוקולי", "קישוא",
                "חציל", "פטריות", "פטריה", "פטרוזיליה", "כוסברה", "שמיר", "נענע", "בצל ירוק", "שעועית ירוקה");
        add(list, Category.VEGETABLES, FRIDGE, 5, "תרד", "תירס", "בזיליקום");
        add(list, Category.VEGETABLES, FRIDGE, 10, "פלפל", "צנון", "סלרי");
        add(list, Category.VEGETABLES, FRIDGE, 14, "כרוב", "סלק", "קולורבי", "דלעת");
        add(list, Category.VEGETABLES, FRIDGE, 21, "גזר");
        add(list, Category.VEGETABLES, CABINET, 30, "בצל", "תפוח אדמה", "תפוחי אדמה");
        add(list, Category.VEGETABLES, CABINET, 21, "בטטה");
        add(list, Category.VEGETABLES, CABINET, 60, "שום");

        // ── פירות ──
        add(list, Category.FRUITS, FRIDGE, 21, "תפוח", "אשכולית", "לימון", "רימון");
        add(list, Category.FRUITS, FRIDGE, 14, "אגס", "תפוז", "קלמנטינה", "קיווי");
        add(list, Category.FRUITS, FRIDGE, 7, "ענבים", "אפרסק", "שזיף", "נקטרינה", "דובדבן", "מנגו",
                "מלון", "אבטיח", "אננס");
        add(list, Category.FRUITS, FRIDGE, 5, "תות", "משמש", "אוכמניות", "פטל");
        add(list, Category.FRUITS, CABINET, 5, "בננה", "אבוקדו");
        add(list, Category.FRUITS, CABINET, 180, "תמר", "צימוקים");

        // ── בשר ודגים ──
        add(list, Category.MEAT, FRIDGE, 2, "עוף", "חזה עוף", "שניצל", "כרעיים", "כנפיים", "הודו",
                "בשר טחון", "קבב", "המבורגר", "כבד", "דג", "סלמון");
        add(list, Category.MEAT, FRIDGE, 3, "בשר", "סטייק");
        add(list, Category.MEAT, FRIDGE, 10, "פסטרמה");
        add(list, Category.MEAT, FRIDGE, 14, "נקניק", "נקניקיות", "נקניקיה");
        add(list, Category.MEAT, CABINET, 365, "טונה", "סרדינים");

        // ── מאפים ──
        add(list, Category.BAKERY, CABINET, 4, "לחם");
        add(list, Category.BAKERY, CABINET, 3, "חלה", "פיתה", "לחמניה", "לאפה", "קרואסון", "בורקס");
        add(list, Category.BAKERY, CABINET, 2, "בגט");
        add(list, Category.BAKERY, CABINET, 5, "עוגה");
        add(list, Category.BAKERY, CABINET, 14, "טורטיה");
        add(list, Category.BAKERY, CABINET, 30, "עוגיות", "עוגיה");
        add(list, Category.BAKERY, CABINET, 90, "קרקר", "פריכיות", "ביסקוויט", "בייגלה", "פירורי לחם");
        add(list, Category.BAKERY, CABINET, 180, "מצה");
        add(list, Category.BAKERY, FREEZER, 180, "בצק עלים", "מלוואח", "ג'חנון", "בצק פיצה");

        // ── משקאות ──
        add(list, Category.DRINKS, CABINET, 365, "מים", "מים מינרליים", "יין", "קפה", "תה");
        add(list, Category.DRINKS, CABINET, 180, "סודה", "קולה", "משקה", "בירה", "מיץ ענבים", "תרכיז");
        add(list, Category.DRINKS, FRIDGE, 10, "מיץ");
        add(list, Category.DRINKS, FRIDGE, 7, "מיץ תפוזים");

        // ── כללי: מקרר ──
        add(list, Category.OTHER, FRIDGE, 28, "ביצים", "ביצה");
        add(list, Category.OTHER, FRIDGE, 10, "חומוס", "סלט");
        add(list, Category.OTHER, FRIDGE, 14, "טופו");
        add(list, Category.OTHER, FRIDGE, 30, "שמרים");
        add(list, Category.OTHER, FRIDGE, 60, "מיונז");
        add(list, Category.OTHER, FRIDGE, 180, "חרדל");

        // ── כללי: ארון ──
        add(list, Category.OTHER, CABINET, 365, "אורז", "פסטה", "אטריות", "קוסקוס", "בורגול", "פתיתים",
                "עדשים", "שעועית", "גרגירי חומוס", "שיבולת שועל", "שמן", "שמן זית", "רסק עגבניות",
                "זיתים", "מלפפון חמוץ", "תירס שימורים", "אבקת אפיה", "קקאו");
        add(list, Category.OTHER, CABINET, 730, "סוכר", "מלח", "חומץ", "דבש");
        add(list, Category.OTHER, CABINET, 365, "פלפל שחור", "פפריקה", "כמון", "כורכום", "קינמון", "אורגנו");
        add(list, Category.OTHER, CABINET, 180, "קמח", "קטשופ", "טחינה", "ריבה", "שוקולד", "ממרח שוקולד",
                "קורנפלקס", "אגוזים", "שקדים", "בוטנים", "חמאת בוטנים", "במבה", "ביסלי", "חטיף");

        // ── כללי: מקפיא ──
        add(list, Category.OTHER, FREEZER, 180, "גלידה", "ארטיק", "שלגון", "צ'יפס", "פיצה");
        add(list, Category.OTHER, FREEZER, 365, "קרח");

        return list;
    }

    private static void add(List<ProductClassification> list, Category category, StorageType storageType,
                            int shelfLifeDays, String... names) {
        for (String name : names) {
            list.add(ProductClassification.builder()
                    .name(normalize(name))
                    .category(category)
                    .storageType(storageType)
                    .shelfLifeDays(shelfLifeDays)
                    .build());
        }
    }
}
