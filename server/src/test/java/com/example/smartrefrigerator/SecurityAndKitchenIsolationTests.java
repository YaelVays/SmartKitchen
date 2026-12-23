package com.example.smartrefrigerator;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * בדיקות אינטגרציה לאבטחה ולהפרדה בין מטבחים.
 *
 * רצות מול מסד בזיכרון שמתמלא בנתוני ההדגמה (DemoDataSeeder):
 *  • israel – שף ראשי במטבח "ישיבת התורה", yehuda – קונה באותו מטבח.
 *  • miriam – שפית ראשית במטבח אחר, "מעון יהלומים".
 * הסיסמה של כולם: 1234.
 */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class SecurityAndKitchenIsolationTests {

    private static final String DEMO_PASSWORD = "1234";

    @Autowired
    private MockMvc mvc;

    // ───────────── התחברות ─────────────

    @Test
    @DisplayName("התחברות עם סיסמה נכונה מחזירה טוקן JWT")
    void loginWithCorrectPasswordReturnsToken() throws Exception {
        String token = login("israel");
        assertThat(token.split("\\.")).hasSize(3);
    }

    @Test
    @DisplayName("התחברות עם סיסמה שגויה נדחית")
    void loginWithWrongPasswordIsRejected() throws Exception {
        mvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("israel", "wrong-password")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("בקשה בלי טוקן למלאי נחסמת")
    void requestWithoutTokenIsRejected() throws Exception {
        mvc.perform(get("/items")).andExpect(status().is4xxClientError());
    }

    @Test
    @DisplayName("טוקן מזויף נחסם")
    void forgedTokenIsRejected() throws Exception {
        String token = login("israel");
        String forged = token.substring(0, token.length() - 4) + "abcd";
        mvc.perform(get("/items").header("Authorization", "Bearer " + forged))
                .andExpect(status().is4xxClientError());
    }

    // ───────────── הרשאות לפי תפקיד ─────────────

    @Test
    @DisplayName("קונה לא יכול לערוך או למחוק מוצר במלאי")
    void shopperCannotEditOrDeleteInventory() throws Exception {
        String shopper = login("yehuda");
        Long itemId = firstId(shopper, "/items");

        mvc.perform(put("/items/" + itemId).header("Authorization", bearer(shopper))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/items/" + itemId).header("Authorization", bearer(shopper)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("שף לא יכול להוסיף מוצר חדש למלאי (זה תפקיד הקונה)")
    void chefCannotAddNewInventoryItem() throws Exception {
        mvc.perform(post("/items/add").header("Authorization", bearer(login("israel")))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("רק שף רואה מתכונים")
    void onlyChefCanAccessRecipes() throws Exception {
        mvc.perform(get("/api/recipes").header("Authorization", bearer(login("yehuda"))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("ניהול משתמשים חסום גם למשתמש מחובר")
    void userManagementIsBlocked() throws Exception {
        mvc.perform(get("/users").header("Authorization", bearer(login("israel"))))
                .andExpect(status().isForbidden());
    }

    // ───────────── הפרדה בין מטבחים ─────────────

    @Test
    @DisplayName("כל מטבח רואה רק את המלאי שלו")
    void kitchensSeeOnlyTheirOwnInventory() throws Exception {
        List<Integer> yeshivaItems = ids(login("israel"), "/items");
        List<Integer> daycareItems = ids(login("miriam"), "/items");

        assertThat(yeshivaItems).isNotEmpty();
        assertThat(daycareItems).isNotEmpty();
        assertThat(Collections.disjoint(yeshivaItems, daycareItems)).isTrue();
    }

    @Test
    @DisplayName("אי אפשר לקרוא, לערוך או למחוק מוצר של מטבח אחר")
    void cannotTouchAnotherKitchensItem() throws Exception {
        Long yeshivaItem = firstId(login("israel"), "/items");
        String otherChef = bearer(login("miriam"));

        mvc.perform(get("/items/" + yeshivaItem).header("Authorization", otherChef))
                .andExpect(status().isNotFound());
        mvc.perform(put("/items/" + yeshivaItem).header("Authorization", otherChef)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"quantity\": 999}"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/items/" + yeshivaItem).header("Authorization", otherChef))
                .andExpect(status().isNotFound());

        // המוצר עדיין קיים אצל המטבח שלו
        mvc.perform(get("/items/" + yeshivaItem).header("Authorization", bearer(login("israel"))))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("כל מטבח רואה רק את רשימת הקניות שלו")
    void kitchensSeeOnlyTheirOwnShoppingList() throws Exception {
        List<Integer> yeshivaList = ids(login("israel"), "/api/shopping-list");
        List<Integer> daycareList = ids(login("miriam"), "/api/shopping-list");

        assertThat(Collections.disjoint(yeshivaList, daycareList)).isTrue();

        if (!yeshivaList.isEmpty()) {
            mvc.perform(get("/api/shopping-list/" + yeshivaList.get(0))
                            .header("Authorization", bearer(login("miriam"))))
                    .andExpect(status().isNotFound());
        }
    }

    // ───────────── עזרים ─────────────

    private String login(String userName) throws Exception {
        return mvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(userName, DEMO_PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private static String credentials(String userName, String password) {
        return "{\"userName\":\"" + userName + "\",\"password\":\"" + password + "\"}";
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private List<Integer> ids(String token, String url) throws Exception {
        String json = mvc.perform(get(url).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$[*].id");
    }

    private Long firstId(String token, String url) throws Exception {
        List<Integer> ids = ids(token, url);
        assertThat(ids).as("expected demo data at " + url).isNotEmpty();
        return ids.get(0).longValue();
    }
}
