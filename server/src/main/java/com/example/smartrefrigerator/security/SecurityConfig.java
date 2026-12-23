package com.example.smartrefrigerator.security;

import com.example.smartrefrigerator.Jwt.*;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.util.List;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
                .cors(cors -> cors.configurationSource(request -> {
                    var corsConfig = new org.springframework.web.cors.CorsConfiguration();
                    corsConfig.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
                    corsConfig.setAllowedMethods(List.of("*"));
                    corsConfig.setAllowedHeaders(List.of("*"));
                    return corsConfig;
                }))
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .authorizeHttpRequests(auth -> auth
                        // ==========================================
                        // 1. נתיבים ציבוריים לחלוטין (ללא התחברות)
                        // ==========================================
                        .requestMatchers("/auth/**").permitAll()
                        .requestMatchers("/users/add").permitAll()

                        // רשימת המטבחים למסך ההרשמה (שם ומקומות פנויים בלבד) - ציבורית
                        .requestMatchers(HttpMethod.GET, "/kitchens").permitAll()

                        // שאר פעולות ניהול המשתמשים (רשימה, עדכון, מחיקה) חסומות לכולם:
                        // אין במערכת תפקיד מנהל, ואף מסך בלקוח אינו משתמש בהן.
                        .requestMatchers("/users/**").denyAll()

                        // ==========================================
                        // 2. הרשאות עבור מלאי המטבח (/items)
                        // ==========================================
                        // צפייה בכל מוצרי המלאי - מותר גם לשף וגם לקונה
                        .requestMatchers(HttpMethod.GET, "/items/**").hasAnyRole("CHEF", "SHOPPER")

                        // הוספת מוצר חדש למלאי - מותר רק לקונה.
                        // השף אינו מכניס מוצרים חדשים למטבח: הוא רק מחזיר כמות של מוצר קיים (PUT).
                        .requestMatchers(HttpMethod.POST, "/items/add").hasRole("SHOPPER")
                        .requestMatchers(HttpMethod.POST, "/items/**").hasRole("CHEF")

                        // עריכה ישירה של מוצר במלאי (עריכה / החזרת כמות) - מותר רק לשף.
                        // הקונה מעדכן את המלאי רק דרך סימון "נרכש" ברשימת הקניות (/api/shopping-list/{id}/purchase).
                        .requestMatchers(HttpMethod.PUT, "/items/**").hasRole("CHEF")

                        // מחיקת מוצר פיזית מהמלאי (אם קיים נתיב כזה) - מותר רק לשף
                        .requestMatchers(HttpMethod.DELETE, "/items/**").hasRole("CHEF")

                        // ==========================================
                        // 3. הרשאות עבור רשימת הקניות (/api/shopping-list)
                        // ==========================================
                        // צפייה ברשימת הקניות - מותר גם לשף וגם לקונה
                        .requestMatchers(HttpMethod.GET, "/api/shopping-list/**").hasAnyRole("CHEF", "SHOPPER")

                        // הוספת מוצר לרשימת הקניות - מותר גם לשף וגם לקונה
                        .requestMatchers(HttpMethod.POST, "/api/shopping-list/**").hasAnyRole("CHEF", "SHOPPER")

                        // עדכון פריט ברשימה - מותר לשניהם; הבדיקה מי רשאי לסמן "נרכש" (קונה)
                        // ומי רשאי להחזיר ל"לרכישה" (שף) נעשית ב-ShoppingListItemService
                        .requestMatchers(HttpMethod.PUT, "/api/shopping-list/**").hasAnyRole("CHEF", "SHOPPER")

                        // הסרת מוצרים מרשימת הקניות - מותר רק לקונה (SHOPPER) כפי שביקשת
                        .requestMatchers(HttpMethod.DELETE, "/api/shopping-list/**").hasRole("SHOPPER")

                        // ==========================================
                        // 3ב. מתכונים (/api/recipes) - רק שף רואה ומשתמש בתכונה זו
                        // ==========================================
                        .requestMatchers("/api/recipes/**").hasRole("CHEF")

                        // ==========================================
                        // 4. נתיבי תפקידים כלליים אחרים (אם קיימים)
                        // ==========================================
                        .requestMatchers("/shopper/**").hasRole("SHOPPER")
                        .requestMatchers("/chef/**").hasRole("CHEF")

                        // ==========================================
                        // 5. הגנה הרמטית סופית
                        // ==========================================
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
