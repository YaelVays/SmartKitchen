package com.example.smartrefrigerator.entities;

import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "users")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString // שדות שעלולים ליצור לולאה אינסופית בהדפסה מסומנים ב-@ToString.Exclude
@EqualsAndHashCode
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Embedded
    private Credential credential;
    @Enumerated(EnumType.STRING)
    private UserRole role; // Enum: SHOPPER או CHEF

    /** המטבח שהמשתמש שייך אליו – כל משתמש שייך למטבח אחד בלבד */
    @ManyToOne
    @JoinColumn(name = "kitchen_id")
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Kitchen kitchen;

    /** מתי הצטרף למטבח – לפיו נבחר שף ראשי חדש (הוותיק ביותר) כשהשף הראשי עוזב */
    @Builder.Default
    private LocalDateTime joinedAt = LocalDateTime.now();
    // בלי cascade: הסרת משתמש מהמטבח אינה מוחקת את המוצרים שהוסיף – הם שייכים למטבח.
    // (לפני מחיקת משתמש, KitchenService מנתק ממנו את המוצרים.)
    @Builder.Default
    @OneToMany(mappedBy = "addedBy")
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<FoodItem> addedItems = new ArrayList<>();

    @Builder.Default
    @OneToMany(mappedBy = "takenBy")
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<FoodItem> takenItems = new ArrayList<>();
}


