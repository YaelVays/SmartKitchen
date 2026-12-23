package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.Credential;
import com.example.smartrefrigerator.entities.FoodItem;
import com.example.smartrefrigerator.entities.Kitchen;
import com.example.smartrefrigerator.entities.User;
import com.example.smartrefrigerator.entities.UserRole;
import com.example.smartrefrigerator.exceptions.BadRequestException;
import com.example.smartrefrigerator.exceptions.DuplicateResourceException;
import com.example.smartrefrigerator.exceptions.ForbiddenException;
import com.example.smartrefrigerator.exceptions.ResourceNotFoundException;
import com.example.smartrefrigerator.repositories.FoodItemRepository;
import com.example.smartrefrigerator.repositories.KitchenRepository;
import com.example.smartrefrigerator.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

/**
 * ניהול המטבחים: רשימת המטבחים, הרשמת משתמש חדש למטבח קיים או למטבח חדש,
 * וצוות המטבח (צפייה, הסרת חבר על ידי השף הראשי, ועזיבה).
 */
@Service
@RequiredArgsConstructor
public class KitchenService {

    private final KitchenRepository kitchenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;
    private final FoodItemRepository foodItemRepository;

    /** כל המטבחים, לפי סדר אלפביתי – למסך ההרשמה. */
    public List<KitchenSummaryDTO> listKitchens() {
        return kitchenRepository.findAll().stream()
                .sorted(Comparator.comparing(Kitchen::getName, String.CASE_INSENSITIVE_ORDER))
                .map(this::summarize)
                .toList();
    }

    public KitchenSummaryDTO summarize(Kitchen kitchen) {
        long chefs = userRepository.countByKitchenAndRole(kitchen, UserRole.CHEF);
        long shoppers = userRepository.countByKitchenAndRole(kitchen, UserRole.SHOPPER);
        String headChefName = kitchen.getHeadChef() != null
                ? kitchen.getHeadChef().getCredential().getUserName()
                : null;
        return new KitchenSummaryDTO(
                kitchen.getId(),
                kitchen.getName(),
                chefs,
                shoppers,
                Math.max(0, Kitchen.MAX_CHEFS - chefs),
                Math.max(0, Kitchen.MAX_SHOPPERS - shoppers),
                headChefName
        );
    }

    /**
     * הרשמת משתמש חדש.
     *  1. שם המשתמש חייב להיות ייחודי בכל המערכת (לפיו מזוהה המטבח בהתחברות).
     *  2. הנרשם מצטרף למטבח קיים (אם יש בו מקום לתפקיד שלו) או מקים מטבח חדש.
     *  3. השף הראשון במטבח הופך לשף הראשי שלו.
     *
     * @Transactional: אם שלב כלשהו נכשל, לא נשאר מטבח חדש בלי משתמש (או להפך).
     */
    @Transactional
    public User register(RegisterDTO dto) {
        Credential credential = dto.getCredential();
        String userName = credential.getUserName() == null ? "" : credential.getUserName().trim();
        if (userName.isEmpty()) {
            throw new BadRequestException("שם משתמש הוא שדה חובה");
        }
        if (userRepository.existsByCredentialUserNameIgnoreCase(userName)) {
            throw new DuplicateResourceException("שם המשתמש \"" + userName + "\" כבר תפוס. יש לבחור שם אחר.");
        }

        boolean joinExisting = dto.getKitchenId() != null;
        boolean createNew = dto.getNewKitchenName() != null && !dto.getNewKitchenName().isBlank();
        if (joinExisting == createNew) {
            throw new BadRequestException("יש לבחור מטבח קיים או להקים מטבח חדש (אחד מהשניים)");
        }

        Kitchen kitchen = joinExisting
                ? joinKitchen(dto.getKitchenId(), dto.getRole())
                : createKitchen(dto.getNewKitchenName().trim());

        User user = User.builder()
                .credential(new Credential(userName, passwordEncoder.encode(credential.getPassword())))
                .role(dto.getRole())
                .kitchen(kitchen)
                .joinedAt(LocalDateTime.now())
                .build();
        user = userRepository.save(user);

        if (dto.getRole() == UserRole.CHEF && kitchen.getHeadChef() == null) {
            kitchen.setHeadChef(user);
            kitchenRepository.save(kitchen);
        }
        return user;
    }

    /** מחזיר את המטבח המבוקש, אחרי בדיקה שיש בו מקום פנוי לתפקיד. */
    private Kitchen joinKitchen(Long kitchenId, UserRole role) {
        Kitchen kitchen = kitchenRepository.findById(kitchenId)
                .orElseThrow(() -> new ResourceNotFoundException("המטבח שנבחר אינו קיים"));

        long current = userRepository.countByKitchenAndRole(kitchen, role);
        int max = Kitchen.maxMembers(role);
        if (current >= max) {
            String roleLabel = role == UserRole.CHEF ? "שפים" : "קונים";
            throw new BadRequestException("המטבח \"" + kitchen.getName() + "\" מלא: יש בו כבר "
                    + max + " " + roleLabel + ". אפשר לבחור מטבח אחר או להקים מטבח חדש.");
        }
        return kitchen;
    }

    private Kitchen createKitchen(String name) {
        if (kitchenRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("כבר קיים מטבח בשם \"" + name + "\". יש לבחור שם אחר.");
        }
        return kitchenRepository.save(Kitchen.builder().name(name).build());
    }

    // ───────────── צוות המטבח והשף הראשי ─────────────

    /** חברי המטבח של המשתמש המחובר: השף הראשי ראשון, ואחריו לפי ותק. */
    public List<KitchenMemberDTO> listMembers() {
        User me = currentUserService.getCurrentUser();
        Kitchen kitchen = currentUserService.getCurrentKitchen();
        Long headChefId = kitchen.getHeadChef() != null ? kitchen.getHeadChef().getId() : null;

        return userRepository.findByKitchenOrderByJoinedAtAsc(kitchen).stream()
                .map(u -> new KitchenMemberDTO(
                        u.getId(),
                        u.getCredential().getUserName(),
                        u.getRole(),
                        u.getJoinedAt(),
                        u.getId().equals(headChefId),
                        u.getId().equals(me.getId())))
                .sorted(Comparator.comparing((KitchenMemberDTO m) -> !m.headChef()))
                .toList();
    }

    /**
     * הסרת חבר מהמטבח – רק השף הראשי רשאי, ורק חבר מהמטבח שלו.
     * החשבון של החבר נמחק (שם המשתמש מתפנה), והוא יכול להירשם מחדש למטבח אחר.
     */
    @Transactional
    public void removeMember(Long userId) {
        User me = currentUserService.getCurrentUser();
        Kitchen kitchen = currentUserService.getCurrentKitchen();

        if (kitchen.getHeadChef() == null || !kitchen.getHeadChef().getId().equals(me.getId())) {
            throw new ForbiddenException("רק השף הראשי רשאי להסיר חברים מהמטבח");
        }
        if (me.getId().equals(userId)) {
            throw new BadRequestException("אי אפשר להסיר את עצמך כאן. כדי לעזוב את המטבח יש לבחור \"עזיבת המטבח\".");
        }
        User member = userRepository.findById(userId)
                .filter(u -> u.getKitchen() != null && u.getKitchen().getId().equals(kitchen.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("המשתמש אינו חבר במטבח הזה"));

        deleteAccount(member, kitchen);
    }

    /**
     * המשתמש המחובר עוזב את המטבח (החשבון שלו נמחק).
     * אם הוא השף הראשי – התפקיד עובר לשף הוותיק ביותר שנשאר במטבח.
     */
    @Transactional
    public void leaveKitchen() {
        User me = currentUserService.getCurrentUser();
        deleteAccount(me, currentUserService.getCurrentKitchen());
    }

    private void deleteAccount(User user, Kitchen kitchen) {
        // המוצרים שהמשתמש הוסיף או לקח נשארים במלאי של המטבח – רק מנתקים אותם ממנו
        for (FoodItem item : foodItemRepository.findByAddedBy(user)) {
            item.setAddedBy(null);
            foodItemRepository.save(item);
        }
        for (FoodItem item : foodItemRepository.findByTakenBy(user)) {
            item.setTakenBy(null);
            foodItemRepository.save(item);
        }

        // אם זה השף הראשי – בוחרים יורש לפני המחיקה: השף הוותיק ביותר מבין הנשארים
        if (kitchen.getHeadChef() != null && kitchen.getHeadChef().getId().equals(user.getId())) {
            User successor = userRepository
                    .findByKitchenAndRoleOrderByJoinedAtAsc(kitchen, UserRole.CHEF).stream()
                    .filter(u -> !u.getId().equals(user.getId()))
                    .findFirst()
                    .orElse(null); // אין שף אחר – המטבח נשאר בלי שף ראשי עד שיצטרף שף
            kitchen.setHeadChef(successor);
            kitchenRepository.save(kitchen);
        }

        userRepository.delete(user);
    }
}
