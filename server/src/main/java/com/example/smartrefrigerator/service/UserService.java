package com.example.smartrefrigerator.service;

import com.example.smartrefrigerator.entities.User;
import com.example.smartrefrigerator.entities.UserRole;
import com.example.smartrefrigerator.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // יצירת משתמש חדש נעשית ב-KitchenService.register (הרשמה למטבח)

    // עדכון משתמש קיים
    public User updateUser(User user) {
        return userRepository.save(user);
    }
    // מחיקת משתמש לפי ID
    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }
    // מציאת משתמש לפי Role
    public Optional<List<User>> findByRole(UserRole role) {
        return Optional.ofNullable(userRepository.findByRole(role));
    }
    // מציאת משתמש לפי ID
    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }
    // רשימת כל המשתמשים
    public List<User> findAll() {
        return userRepository.findAll();
    }
}
