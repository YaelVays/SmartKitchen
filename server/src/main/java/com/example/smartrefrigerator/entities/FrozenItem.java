package com.example.smartrefrigerator.entities;

import jakarta.persistence.Entity;
import lombok.*;
import lombok.experimental.SuperBuilder;

@SuperBuilder
@Entity
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
public class FrozenItem extends FoodItem {
    private boolean cook;
    private boolean bake;
}

//package com.example.smartrefrigerator.entities;
//
//import jakarta.persistence.Entity;
//import lombok.*;
//import lombok.experimental.SuperBuilder;
//
//@SuperBuilder
//@Entity
//@Getter @Setter
//@NoArgsConstructor
//@AllArgsConstructor
//public class FrozenItem extends FoodItem {
//    private boolean cook;
//    private boolean bake;
//}
