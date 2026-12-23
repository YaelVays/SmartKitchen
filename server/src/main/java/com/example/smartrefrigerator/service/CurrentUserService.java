package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.User;
import com.example.smartrefrigerator.exceptions.ForbiddenException;
import com.example.smartrefrigerator.exceptions.UnauthorizedException;
import com.example.smartrefrigerator.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/**
 * מי המשתמש המחובר בבקשה הנוכחית, ולאיזה מטבח הוא שייך.
 *
 * זהו הבסיס להפרדה בין המטבחים: כל שירות ששולף או שומר נתונים שואל כאן
 * "מה המטבח הנוכחי?" ומגביל את עצמו אליו.
 *
 * המשתמש נטען מהמסד בכל בקשה (ולא נקרא מהטוקן), כך שמי שהוסר מהמטבח
 * מאבד את הגישה מיד – גם אם הטוקן שלו עדיין בתוקף.
 */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    /** המשתמש המחובר. זורק 401 אם אין התחברות, או אם המשתמש כבר לא קיים במערכת. */
    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null) {
            throw new UnauthorizedException("נדרשת התחברות");
        }
        return userRepository.findByCredentialUserName(auth.getName())
                .orElseThrow(() -> new UnauthorizedException("המשתמש אינו קיים עוד במערכת. יש להירשם מחדש."));
    }

    /** המטבח של המשתמש המחובר. זורק 403 אם המשתמש אינו משויך למטבח. */
    public Kitchen getCurrentKitchen() {
        Kitchen kitchen = getCurrentUser().getKitchen();
        if (kitchen == null) {
            throw new ForbiddenException("המשתמש אינו משויך לאף מטבח");
        }
        return kitchen;
    }
}
