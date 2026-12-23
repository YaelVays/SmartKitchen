package com.example.smartrefrigerator.entities;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@NoArgsConstructor
@AllArgsConstructor
@Data  // get set
@ToString
@Embeddable  // לא טבלה בפני עצמה, השדות יכולות להכנס לטבלה אחרת
public class Credential {
    @NotBlank(message = "Username is required")
    // ייחודי בכל המערכת: לפי שם המשתמש מזהים בהתחברות לאיזה מטבח הוא שייך
    @Column(unique = true)
    private String userName;

    @NotBlank(message = "Password is required")
    @Size(min = 1, message = "Password must be at least 6 characters")
    // WRITE_ONLY: הסיסמה מתקבלת מהלקוח (הרשמה / התחברות) אבל לעולם לא נשלחת חזרה בתשובות השרת
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;
}
