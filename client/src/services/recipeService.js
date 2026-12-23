// src/services/recipeService.js
const API = 'http://localhost:8080/api/recipes';

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// השרת מחזיר שגיאות כ-JSON: { message, status, path, timestamp } - מציגים רק את ההודעה
async function readErrorMessage(response) {
  if (response.status === 401) return 'פג תוקף ההתחברות. אנא התחבר מחדש.';
  if (response.status === 403) return 'אין לך הרשאה לפעולה הזו (נדרש תפקיד שף).';

  const text = await response.text().catch(() => '');
  try {
    const json = JSON.parse(text);
    if (json && (json.message || json.error)) return json.message || json.error;
  } catch {
    /* לא JSON */
  }
  return text || `שגיאה בשרת (${response.status})`;
}

async function request(path = '', options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      headers: getAuthHeaders(),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('הבקשה ארכה יותר מדי זמן. נסה שוב.');
    }
    throw new ApiError('לא ניתן להתחבר לשרת (http://localhost:8080). ודא שהשרת רץ ונסה שוב.');
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }
  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/** כל המתכונים במאגר (כולל מצב חי של המצרכים מול המלאי) */
export const fetchAllRecipes = () => request('');

/** חיפוש חופשי: שם מתכון, תיאור ושמות מצרכים */
export const searchRecipes = (query) => request(`/search?name=${encodeURIComponent(query)}`);

export const createRecipe = (data) =>
  request('', { method: 'POST', body: JSON.stringify(data) });

export const deleteRecipe = (id) => request(`/${id}`, { method: 'DELETE' });

/** מצב ה-AI המקומי (Ollama): האם רץ והאם המודל מותקן */
export const fetchAiStatus = () => request('/ai/status', {}, 8000);

/**
 * מבקש מהשף החכם מתכון. ה-AI המקומי יכול לקחת זמן - ממתינים עד 10 דקות.
 * אם הבקשה אינה בקשת מתכון מוחזר { recipeRequest: false, message }.
 */
export const askChef = (requestText, exclude = []) =>
  request(
    '/ai/suggest',
    { method: 'POST', body: JSON.stringify({ request: requestText, exclude }) },
    600000
  );

// שם ישן - נשמר לתאימות
export const createAiSuggestion = askChef;

/** "אהבתי" - שומר במאגר ומוסיף את החסרים לרשימת הקניות */
export const saveAiRecipe = (draft) =>
  request('/ai/save', { method: 'POST', body: JSON.stringify(draft) });

/** סימון "הוכן" - מוריד את המצרכים מהמלאי */
export const markPrepared = (id) => request(`/${id}/prepare`, { method: 'POST' });
