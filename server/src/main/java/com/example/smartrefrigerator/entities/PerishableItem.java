package com.example.smartrefrigerator.entities;

import jakarta.persistence.Entity;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;

@Entity
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
//@Builder
@ToString(callSuper = true)
@EqualsAndHashCode(callSuper = true)
public class PerishableItem extends FoodItem {
    private boolean requiresRefrigeration;
}



//package com.example.smartrefrigerator.entities;
//
//import jakarta.persistence.Entity;
//import lombok.*;
//import lombok.experimental.SuperBuilder;
//
//import java.time.LocalDate;
//
//@Entity
//@Getter @Setter
//@NoArgsConstructor
//@AllArgsConstructor
//@SuperBuilder
////@Builder
//@ToString(callSuper = true)
//@EqualsAndHashCode(callSuper = true)
//public class PerishableItem extends FoodItem {
//    private boolean requiresRefrigeration;
//}
//
