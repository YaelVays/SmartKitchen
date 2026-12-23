package com.example.smartrefrigerator.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * מטבח – יחידה נפרדת במערכת.
 * לכל מטבח צוות משלו (עד 3 שפים ועד 7 קונים), מלאי משלו, רשימת קניות משלו
 * ומתכונים שמורים משלו. משתמש שייך למטבח אחד בלבד.
 *
 * בכוונה בלי @Data / @EqualsAndHashCode / @ToString: המטבח מצביע על משתמש (השף הראשי)
 * והמשתמש מצביע חזרה על המטבח, ומתודות אוטומטיות כאלה היו נכנסות ללולאה אינסופית.
 */
@Entity
@Table(name = "kitchens")
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Kitchen {

    /** מגבלות הצוות בכל מטבח */
    public static final int MAX_CHEFS = 3;
    public static final int MAX_SHOPPERS = 7;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** שם המטבח – ייחודי בכל המערכת */
    @Column(nullable = false, unique = true)
    private String name;

    /**
     * השף הראשי: רשאי לראות את צוות המטבח ולהסיר ממנו חברים.
     * null כשאין במטבח אף שף (למשל מטבח שהוקם על ידי קונה).
     */
    @ManyToOne
    @JoinColumn(name = "head_chef_id")
    @JsonIgnore
    private User headChef;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /** כמה חברים מותר במטבח לתפקיד נתון */
    public static int maxMembers(UserRole role) {
        return role == UserRole.CHEF ? MAX_CHEFS : MAX_SHOPPERS;
    }
}
