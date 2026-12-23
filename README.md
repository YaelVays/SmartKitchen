# SmartKitchen

מערכת לניהול מטבח חכם: מלאי מוצרים, רשימת קניות, מתכונים (כולל הצעות מתכונים בעזרת AI מקומי) וצוות מטבח.

## מבנה הפרויקט

- `client/` - צד לקוח: React + Vite + Redux Toolkit + MUI + Tailwind
- `server/` - צד שרת: Java Spring Boot + Spring Security (JWT) + H2

## הרצה מקומית

### שרת
```bash
cd server
./mvnw spring-boot:run
```
השרת עולה בכתובת `http://localhost:8080`. מסד הנתונים (H2) נוצר אוטומטית בתיקייה `server/data/`.

להצעות מתכונים בעזרת AI יש להתקין [Ollama](https://ollama.com) ולהריץ:
```bash
ollama pull qwen2.5:7b
ollama serve
```

### לקוח
```bash
cd client
npm install
npm run dev
```