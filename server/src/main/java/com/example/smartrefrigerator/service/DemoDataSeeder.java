package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Credential;
import com.example.smartrefrigerator.entities.FoodItem;
import com.example.smartrefrigerator.entities.FrozenItem;
import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.PerishableItem;
import com.example.smartrefrigerator.entities.StorageType;
import com.example.smartrefrigerator.entities.User;
import com.example.smartrefrigerator.entities.UserRole;
import com.example.smartrefrigerator.repositories.FoodItemRepository;
import com.example.smartrefrigerator.repositories.KitchenRepository;
import com.example.smartrefrigerator.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

/**
 * נתוני הדגמה: שלושה מטבחים עם צוות, מלאי ורשימת קניות.
 *
 * רץ בעליית השרת, ורק כשאין במסד אף מטבח (מסד ריק) – כך שהוא לעולם אינו
 * דורס או משכפל נתונים קיימים. כדי להתחיל מחדש: לעצור את השרת, למחוק את
 * הקבצים בתיקיית data, ולהפעיל שוב.
 *
 * הסיסמה של כל משתמשי ההדגמה: 1234
 *
 * רץ אחרי ProductClassifierService (@Order(10)), כי המלאי מסווג לפי המילון.
 */
@Slf4j
@Component
@Order(20)
@RequiredArgsConstructor
public class DemoDataSeeder implements ApplicationRunner {

    private static final String DEMO_PASSWORD = "1234";

    private final KitchenRepository kitchenRepository;
    private final UserRepository userRepository;
    private final FoodItemRepository foodItemRepository;
    private final ShoppingListRestocker shoppingListRestocker;
    private final ProductClassifierService classifier;
    private final PasswordEncoder passwordEncoder;

    /** סופר את הימים אחורה לתאריכי ההצטרפות, כך שהוותק תואם את סדר היצירה */
    private int seniorityDays;

    @Override
    public void run(ApplicationArguments args) {
        if (kitchenRepository.count() > 0) {
            return; // כבר יש נתונים – לא נוגעים
        }
        seniorityDays = 400;

        seedYeshiva();
        seedDaycare();
        seedAfterSchool();

        log.info("נתוני הדגמה נוצרו: {} מטבחים, {} משתמשים, {} מוצרים במלאי (סיסמה לכולם: {})",
                kitchenRepository.count(), userRepository.count(), foodItemRepository.count(), DEMO_PASSWORD);
    }

    // ───────────── מטבח 1: ישיבת התורה – מטבח מוסדי גדול ─────────────

    private void seedYeshiva() {
        Kitchen k = kitchen("ישיבת התורה");
        k.setHeadChef(user(k, "israel", UserRole.CHEF));
        user(k, "yonatan", UserRole.CHEF);
        user(k, "efi", UserRole.CHEF);
        user(k, "yehuda", UserRole.SHOPPER);
        user(k, "yosef", UserRole.SHOPPER);
        user(k, "muhammad", UserRole.SHOPPER);
        user(k, "abed", UserRole.SHOPPER);
        kitchenRepository.save(k);

        // בשר ועוף
        item(k, "עוף", 25, "kg", 0);
        item(k, "בשר טחון", 10, "kg", 1);
        item(k, "שניצל", 15, "kg", 0);
        item(k, "נקניקיות", 12, "package", 4);
        // ירקות ופירות
        item(k, "עגבניה", 15, "kg", 2);
        item(k, "מלפפון", 15, "kg", 1);
        item(k, "פלפל", 8, "kg", 3);
        item(k, "גזר", 10, "kg", 5);
        item(k, "כרוב", 6, "unit", 4);
        item(k, "בצל", 20, "kg", 6);
        item(k, "תפוח אדמה", 40, "kg", 8);
        item(k, "שום", 2, "kg", 10);
        item(k, "לימון", 5, "kg", 6);
        item(k, "תפוח", 20, "kg", 5);
        item(k, "תפוז", 15, "kg", 3);
        // מאפים
        item(k, "לחם", 40, "unit", 1);
        item(k, "חלה", 30, "unit", 0);
        item(k, "פיתה", 100, "unit", 1);
        // יבשים ושימורים
        item(k, "אורז", 30, "kg", 30);
        item(k, "פסטה", 20, "kg", 45);
        item(k, "קמח", 25, "kg", 20);
        item(k, "סוכר", 10, "kg", 60);
        item(k, "מלח", 5, "kg", 90);
        item(k, "שמן", 10, "l", 40);
        item(k, "רסק עגבניות", 24, "unit", 30);
        item(k, "טונה", 48, "unit", 50);
        item(k, "קטשופ", 6, "unit", 25);
        item(k, "טחינה", 6, "kg", 35);
        item(k, "פפריקה", 1, "kg", 70);
        // מקרר – כללי
        item(k, "ביצים", 180, "unit", 6);
        item(k, "חומוס", 5, "kg", 3);
        item(k, "מיונז", 4, "unit", 15);
        // משקאות
        item(k, "קפה", 3, "kg", 40);
        item(k, "תה", 4, "package", 80);
        item(k, "מים", 60, "l", 30);
        // מקפיא
        item(k, "צ'יפס", 20, "kg", 20);
        item(k, "בצק עלים", 10, "package", 30);

        shopping(k, "מרגרינה", 10, "unit");
        shopping(k, "קוסקוס", 8, "kg");
        shopping(k, "עגבניות שרי", 3, "kg");   // מוכר חלקית – ייפתח חלון אישור סיווג
        shopping(k, "קינואה", 5, "kg");        // לא מוכר – ייפתח חלון סיווג
    }

    // ───────────── מטבח 2: מעון יהלומים – מעון יום לפעוטות ─────────────

    private void seedDaycare() {
        Kitchen k = kitchen("מעון יהלומים");
        k.setHeadChef(user(k, "miriam", UserRole.CHEF));
        user(k, "noa", UserRole.SHOPPER);
        user(k, "rut", UserRole.SHOPPER);
        kitchenRepository.save(k);

        // מוצרי חלב
        item(k, "חלב", 12, "l", 2);
        item(k, "יוגורט", 30, "unit", 4);
        item(k, "גבינה לבנה", 8, "unit", 5);
        item(k, "קוטג'", 6, "unit", 3);
        item(k, "גבינה צהובה", 2, "kg", 8);
        item(k, "חמאה", 4, "unit", 20);
        // פירות וירקות
        item(k, "בננה", 4, "kg", 1);
        item(k, "תפוח", 5, "kg", 6);
        item(k, "אגס", 3, "kg", 4);
        item(k, "אבוקדו", 2, "kg", 2);
        item(k, "מלפפון", 4, "kg", 2);
        item(k, "עגבניה", 4, "kg", 3);
        item(k, "גזר", 3, "kg", 7);
        item(k, "בטטה", 3, "kg", 5);
        item(k, "קישוא", 3, "kg", 2);
        // עוף, ביצים ומאפים
        item(k, "עוף", 6, "kg", 0);
        item(k, "ביצים", 60, "unit", 9);
        item(k, "לחם", 8, "unit", 1);
        // יבשים
        item(k, "אורז", 5, "kg", 60);
        item(k, "פסטה", 6, "kg", 40);
        item(k, "פתיתים", 4, "kg", 50);
        item(k, "שיבולת שועל", 3, "kg", 30);
        item(k, "קורנפלקס", 5, "package", 25);
        item(k, "ביסקוויט", 6, "package", 15);
        item(k, "שמן זית", 2, "l", 60);
        item(k, "טחינה", 2, "kg", 20);
        item(k, "מים", 20, "l", 10);

        shopping(k, "תות", 2, "kg");
        shopping(k, "במבה", 10, "package");
        shopping(k, "מעדן", 24, "unit");
        shopping(k, "דייסה", 6, "package");    // לא מוכר – ייפתח חלון סיווג
    }

    // ───────────── מטבח 3: צהרון פרחים – ארוחות צהריים לילדים ─────────────

    private void seedAfterSchool() {
        Kitchen k = kitchen("צהרון פרחים");
        k.setHeadChef(user(k, "moshe", UserRole.CHEF));
        user(k, "abdul", UserRole.CHEF);
        user(k, "yehezkel", UserRole.SHOPPER);
        user(k, "mustafa", UserRole.SHOPPER);
        kitchenRepository.save(k);

        // מקרר
        item(k, "שניצל", 8, "kg", 0);
        item(k, "נקניקיות", 4, "package", 5);
        item(k, "גבינה צהובה", 3, "kg", 10);
        item(k, "חומוס", 3, "kg", 2);
        item(k, "חלב", 6, "l", 3);
        item(k, "שוקו", 10, "l", 2);
        item(k, "ביצים", 60, "unit", 12);
        item(k, "מיץ", 8, "l", 3);
        // ירקות ופירות
        item(k, "מלפפון", 6, "kg", 2);
        item(k, "עגבניה", 6, "kg", 3);
        item(k, "פלפל", 3, "kg", 4);
        item(k, "תפוח", 6, "kg", 8);
        item(k, "תפוז", 6, "kg", 5);
        item(k, "בננה", 5, "kg", 1);
        // מאפים
        item(k, "לחם", 12, "unit", 1);
        item(k, "פיתה", 40, "unit", 1);
        // יבשים ושימורים
        item(k, "פתיתים", 6, "kg", 40);
        item(k, "פסטה", 8, "kg", 30);
        item(k, "אורז", 6, "kg", 45);
        item(k, "קטשופ", 4, "unit", 20);
        item(k, "טונה", 24, "unit", 60);
        item(k, "תירס שימורים", 12, "unit", 35);
        item(k, "שמן", 4, "l", 25);
        // מקפיא
        item(k, "צ'יפס", 10, "kg", 15);
        item(k, "פיצה", 20, "unit", 10);
        item(k, "ארטיק", 60, "unit", 20);

        shopping(k, "לחמניות", 30, "unit");
        shopping(k, "גבינת שמנת", 4, "unit");
        shopping(k, "מלפפון חמוץ", 6, "unit");
        shopping(k, "שקדי מרק", 5, "package");  // לא מוכר – ייפתח חלון סיווג
    }

    // ───────────── עזר ─────────────

    private Kitchen kitchen(String name) {
        return kitchenRepository.save(Kitchen.builder().name(name).build());
    }

    private User user(Kitchen kitchen, String userName, UserRole role) {
        User user = User.builder()
                .credential(new Credential(userName, passwordEncoder.encode(DEMO_PASSWORD)))
                .role(role)
                .kitchen(kitchen)
                .joinedAt(LocalDateTime.now().minusDays(seniorityDays--))
                .build();
        return userRepository.save(user);
    }

    /**
     * מוסיף מוצר למלאי. הקטגוריה, מקום האחסון וימי חיי המדף נלקחים ממילון הסיווג.
     *
     * @param daysAgo לפני כמה ימים המוצר נקנה – כדי שתאריכי התפוגה יהיו מגוונים וריאליים
     */
    private void item(Kitchen kitchen, String name, double quantity, String unit, int daysAgo) {
        Optional<ProductClassifierService.Match> match = classifier.classify(kitchen, name);
        if (match.isEmpty()) {
            log.warn("נתוני הדגמה: המוצר \"{}\" אינו במילון הסיווג – דילוג", name);
            return;
        }
        ProductClassifierService.Match m = match.get();
        // לפחות יום אחד עד התפוגה, כדי שנתוני ההדגמה לא יתחילו עם מוצרים פגי תוקף
        LocalDate expiry = LocalDate.now().plusDays(Math.max(1, m.shelfLifeDays() - daysAgo));

        FoodItem item;
        if (m.storageType() == StorageType.FROZEN) {
            item = FrozenItem.builder()
                    .name(name).quantity(quantity).unit(unit)
                    .category(m.category()).expiryDate(expiry).kitchen(kitchen)
                    .build();
        } else {
            item = PerishableItem.builder()
                    .name(name).quantity(quantity).unit(unit)
                    .category(m.category()).expiryDate(expiry).kitchen(kitchen)
                    .requiresRefrigeration(m.storageType() == StorageType.REFRIGERATED)
                    .build();
        }
        foodItemRepository.save(item);
    }

    private void shopping(Kitchen kitchen, String name, double quantity, String unit) {
        shoppingListRestocker.request(kitchen, name, quantity, unit);
    }
}
