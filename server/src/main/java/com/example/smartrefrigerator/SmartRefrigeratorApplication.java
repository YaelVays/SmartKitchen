// src/main/java/com/example/smartrefrigerator/SmartRefrigeratorApplication.java
package com.example.smartrefrigerator;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * @EnableScheduling – מאפשר את ExpiredItemsScheduler לרוץ אוטומטית כל יום.
 */
@SpringBootApplication
@EnableScheduling
public class SmartRefrigeratorApplication {
	public static void main(String[] args) {
		SpringApplication.run(SmartRefrigeratorApplication.class, args);
	}
}

//package com.example.smartrefrigerator;
//
//import org.springframework.boot.SpringApplication;
//import org.springframework.boot.autoconfigure.SpringBootApplication;
//
//@SpringBootApplication
//public class SmartRefrigeratorApplication {
//
//	public static void main(String[] args) {
//		SpringApplication.run(SmartRefrigeratorApplication.class, args);
//	}
//
//}
