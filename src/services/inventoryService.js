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

export async function deleteInventoryItem(id) {
  return request(`${API_BASE}/${id}`, {
    method: 'DELETE',
  });
}
