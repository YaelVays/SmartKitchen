// src/services/kitchenService.js
// קריאות לשרת בנושא מטבחים: רשימת המטבחים (להרשמה), המטבח שלי, וצוות המטבח.

const API_BASE = 'http://localhost:8080/kitchens';

async function request(url, options = {}) {
  const token = localStorage.getItem('token');
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    // השרת מחזיר שגיאה כ-JSON ({ message, status, ... }) – שולפים רק את ההודעה
    const text = await response.text();
    let message = text;
    try {
      message = JSON.parse(text).message || text;
    } catch {
      // התשובה אינה JSON
    }
    const error = new Error(message || 'שגיאה בשרת');
    error.status = response.status; // מאפשר למסכים לזהות 401 ולהתנתק
    throw error;
  }

  return response.status === 204 ? null : response.json();
}

/**
 * כל המטבחים – למסך ההרשמה (לא דורש התחברות).
 * כל מטבח: { id, name, chefs, shoppers, freeChefSlots, freeShopperSlots, headChefName }
 */
export function fetchKitchens() {
  return request(API_BASE);
}

/** המטבח של המשתמש המחובר (באותו מבנה כמו ברשימה). */
export function fetchMyKitchen() {
  return request(`${API_BASE}/mine`);
}

/** צוות המטבח: [{ id, userName, role, joinedAt, headChef, me }] */
export function fetchKitchenMembers() {
  return request(`${API_BASE}/mine/members`);
}

/** הסרת חבר מהמטבח – השף הראשי בלבד. */
export function removeKitchenMember(userId) {
  return request(`${API_BASE}/mine/members/${userId}`, { method: 'DELETE' });
}

/** עזיבת המטבח – החשבון של המשתמש המחובר נמחק. */
export function leaveKitchen() {
  return request(`${API_BASE}/mine/members/me`, { method: 'DELETE' });
}
