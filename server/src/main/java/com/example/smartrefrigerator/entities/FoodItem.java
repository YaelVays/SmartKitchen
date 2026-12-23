package com.example.smartrefrigerator.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import java.time.LocalDate;

@SuperBuilder
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
// ── Jackson: שדה "@type" ייכתב ב-JSON אוטומטית כדי שהלקוח יוכל לזהות את סוג המוצר ──
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "@type")
@JsonSubTypes({
        @JsonSubTypes.Type(value = FrozenItem.class,     name = "FrozenItem"),
        @JsonSubTypes.Type(value = PerishableItem.class, name = "PerishableItem")
})
public abstract class FoodItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private double quantity;
    private String unit;

    @Enumerated(EnumType.STRING)
    private Category category;

    private LocalDate expiryDate;

    @ManyToOne
    @JoinColumn(name = "user_id_added")
    @JsonIgnore
    private User addedBy;

    @ManyToOne
    @JoinColumn(name = "user_id_taken")
    @JsonIgnore
    private User takenBy;

    /** המטבח שהמוצר שייך למלאי שלו */
    @ManyToOne
    @JoinColumn(name = "kitchen_id")
    @JsonIgnore
    private Kitchen kitchen;

    /**
     * שדה וירטואלי – מחושב בזמן סריאליזציה בלבד, לא נשמר ב-DB.
     * מאפשר ללקוח לדעת היכן שייך המוצר מבלי לנתח שדות פנימיים.
     *
     * PerishableItem עם requiresRefrigeration=true  → "REFRIGERATED"
     * PerishableItem עם requiresRefrigeration=false → "CABINET"
     * FrozenItem (cook/bake)                        → "FROZEN"
     */
    @Transient
    public String getStorageType() {
        if (this instanceof FrozenItem) {
            return "FROZEN";
        }
        if (this instanceof PerishableItem p) {
            return p.isRequiresRefrigeration() ? "REFRIGERATED" : "CABINET";
        }
        return "UNKNOWN";
    }
}


//package com.example.smartrefrigerator.entities;
//
//import jakarta.persistence.*;
//import lombok.*;
//import lombok.experimental.SuperBuilder;
//import com.fasterxml.jackson.annotation.JsonIgnore;
//import java.time.LocalDate;
//@SuperBuilder
//@Getter @Setter
//@NoArgsConstructor
//@AllArgsConstructor
//@Entity
//public abstract class FoodItem {
//    @Id
//    @GeneratedValue(strategy = GenerationType.IDENTITY)
//    private Long id;
//
//    private String name;
//    private double quantity;
//    private String unit;
//
//    @Enumerated(EnumType.STRING)
//    private Category category;
//
//    private LocalDate expiryDate;
//
//     @ManyToOne
//    @JoinColumn(name = "user_id_added")
//     @JsonIgnore
//    private User addedBy; // הקשר למשתמש שהוסיף את הפריט
//    @ManyToOne
//    @JoinColumn(name = "user_id_taken")
//    @JsonIgnore
//    private User takenBy;
//
//}
