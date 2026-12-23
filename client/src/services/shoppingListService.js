const API_URL = 'http://localhost:8080/api';

/**
 * פונקציית עזר פרטית לקבלת כותרות הבקשה יחד עם טוקן האימות
 */
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

/**
 * Fetch all shopping list items
 */
export const fetchShoppingList = async () => {
  const response = await fetch(`${API_URL}/shopping-list`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch shopping list: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * Create a new shopping list item
 */
export const createShoppingListItem = async (itemData) => {
  const response = await fetch(`${API_URL}/shopping-list`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(itemData),
  });

  if (!response.ok) {
    // הודעת השרת בלבד (בעברית), בלי קוד השגיאה וה-JSON הגולמי
    throw new Error(await readErrorMessage(response));
  }

  const data = await response.json();
  return data;
};

/**
 * Update a shopping list item (mark as purchased, etc.)
 */
export const updateShoppingListItem = async (id, itemData) => {
  const response = await fetch(`${API_URL}/shopping-list/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(itemData),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const data = await response.json();
  return data;
};

/**
 * מחלץ הודעת שגיאה קריאה מתשובת שגיאה של השרת (JSON עם שדה message, או טקסט רגיל).
 */
const readErrorMessage = async (response) => {
  const text = await response.text();
  let message = text;
  try {
    message = JSON.parse(text).message || text;
  } catch {
    // התשובה אינה JSON – משתמשים בטקסט כמו שהוא
  }
  // תשובה בלי הודעה (למשל חסימת הרשאה של השרת) – מחזירים את קוד השגיאה,
  // וה-hook מתרגם אותו להודעה בעברית
  return message || `status ${response.status}`;
};

/**
 * מה יקרה אם הפריט יסומן כנרכש.
 * מחזיר { inInventory, needsClassification, suggestion }, כאשר suggestion הוא
 * הסיווג שהמילון מציע: { known, exact, category, storageType, shelfLifeDays, expiryDate }.
 */
export const previewPurchase = async (id) => {
  const response = await fetch(`${API_URL}/shopping-list/${id}/purchase-preview`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  return response.json();
};

/**
 * סימון פריט כנרכש והכנסתו למלאי (קונה בלבד).
 * classification אופציונלי: { category, storageType, expiryDate } – חובה למוצר שאינו במילון.
 */
export const purchaseShoppingListItem = async (id, classification = {}) => {
  const response = await fetch(`${API_URL}/shopping-list/${id}/purchase`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(classification),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  return response.json();
};

/**
 * Delete a shopping list item
 */
export const deleteShoppingListItem = async (id) => {
  const response = await fetch(`${API_URL}/shopping-list/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.status === 204 ? null : response.json();
};
