const API_BASE = 'http://localhost:8080/items';

async function request(url, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'שגיאה בשרת');
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchInventory(signal) {
  return request(`${API_BASE}`, { method: 'GET', signal });
}

export async function fetchInventoryItem(id) {
  return request(`${API_BASE}/${id}`);
}

export async function createInventoryItem(item) {
  return request(`${API_BASE}/add`, {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export async function updateInventoryItem(id, item) {
  return request(`${API_BASE}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  });
}

/**
 * סיווג מוצר לפי שם, ממילון הסיווג בשרת.
 * מחזיר { known, exact, category, storageType, shelfLifeDays, expiryDate }.
 * known=false פירושו שהמוצר אינו במילון ונדרש סיווג ידני.
 */
export async function classifyProduct(name) {
  return request(`${API_BASE}/classify?name=${encodeURIComponent(name)}`);
}

/**
 * תאריך תפוגה מוצע לצירוף של קטגוריה ומקום אחסון.
 * מחזיר { shelfLifeDays, expiryDate }.
 */
export async function fetchSuggestedShelfLife(category, storageType) {
  return request(`${API_BASE}/shelf-life?category=${category}&storageType=${storageType}`);
}

export async function deleteInventoryItem(id) {
  return request(`${API_BASE}/${id}`, {
    method: 'DELETE',
  });
}
