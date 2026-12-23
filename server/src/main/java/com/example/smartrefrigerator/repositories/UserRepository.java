package com.example.smartrefrigerator.repositories;

import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.User;
import com.example.smartrefrigerator.entities.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findByRole(UserRole role);
    Optional<User> findByCredentialUserName(String userName);

    /** האם שם המשתמש כבר תפוס (בלי להתחשב באותיות גדולות/קטנות) */
    boolean existsByCredentialUserNameIgnoreCase(String userName);

    /** כמה חברים יש במטבח בתפקיד נתון – לבדיקת המגבלה (3 שפים, 7 קונים) */
    long countByKitchenAndRole(Kitchen kitchen, UserRole role);

    /** כל חברי המטבח, מהוותיק לחדש */
    List<User> findByKitchenOrderByJoinedAtAsc(Kitchen kitchen);

    /** חברי המטבח בתפקיד נתון, מהוותיק לחדש – לבחירת שף ראשי חדש */
    List<User> findByKitchenAndRoleOrderByJoinedAtAsc(Kitchen kitchen, UserRole role);
}

