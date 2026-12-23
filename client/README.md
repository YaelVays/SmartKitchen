# SmartKitchen – Client

צד הלקוח של SmartKitchen: React 19 + Vite, ניהול מצב עם Redux Toolkit, טפסים עם React Hook Form ו-Yup, ועיצוב עם MUI ו-Tailwind.

## הרצה

```bash
npm install
npm run dev      # שרת פיתוח בכתובת http://localhost:5173
npm run lint     # בדיקת קוד (ESLint)
npm run build    # בנייה לייצור לתיקייה dist/
```

הלקוח פונה לשרת בכתובת `http://localhost:8080`, ולכן צריך להריץ קודם את השרת (ראו [README הראשי](../README.md)).

## מבנה התיקיות

```
src/
├── app/            store של Redux
├── features/       מסכים לפי תחום
│   ├── auth/           התחברות והרשמה (כולל בחירת מטבח)
│   ├── inventory/      מלאי המטבח: צפייה, עריכה והחזרת מוצרים
│   ├── shopping-list/  רשימת קניות וסיווג מוצרים שנרכשו
│   ├── recipes/        מאגר מתכונים וצ'אט מתכונים עם AI (לשף בלבד)
│   └── kitchen/        צוות המטבח
├── hooks/          hooks לטעינת נתונים מהשרת
├── services/       קריאות HTTP לשרת (עם טוקן JWT)
├── components/     רכיבים משותפים (חלונות אישור, הודעות שגיאה והצלחה)
└── layouts/        מבנה העמוד והתפריט
```

## התחברות והרשאות

אחרי התחברות הטוקן (JWT) נשמר ב-`localStorage` ונשלח בכותרת `Authorization` בכל בקשה. המסכים והפעולות מוצגים לפי התפקיד שבטוקן (שף או קונה), וההרשאות עצמן נאכפות בשרת.
