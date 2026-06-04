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
  try {
    console.log(`[API] GET ${API_URL}/shopping-list`);
    const response = await fetch(`${API_URL}/shopping-list`, {
      method: 'GET',
      headers: getAuthHeaders(), // ✅ הטוקן מוזרק כאן
    });
    console.log(`[API] Response Status:`, response.status, response.statusText);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch shopping list: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    console.log(`[API] Response Data:`, data);
    return data;
  } catch (err) {
    console.error(`[API] Fetch Error:`, err);
    throw err;
  }
};

/**
 * Create a new shopping list item
 */
export const createShoppingListItem = async (itemData) => {
  try {
    console.log(`[API] POST ${API_URL}/shopping-list`, itemData);
    const response = await fetch(`${API_URL}/shopping-list`, {
      method: 'POST',
      headers: getAuthHeaders(), // ✅ הטוקן מוזרק כאן
      body: JSON.stringify(itemData),
    });
    console.log(`[API] Response Status:`, response.status, response.statusText);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create shopping item: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    console.log(`[API] Response Data:`, data);
    return data;
  } catch (err) {
    console.error(`[API] Create Error:`, err);
    throw err;
  }
};

/**
 * Update a shopping list item (mark as purchased, etc.)
 */
export const updateShoppingListItem = async (id, itemData) => {
  try {
    console.log(`[API] PUT ${API_URL}/shopping-list/${id}`, itemData);
    const response = await fetch(`${API_URL}/shopping-list/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(), // ✅ הטוקן מוזרק כאן
      body: JSON.stringify(itemData),
    });
    console.log(`[API] Response Status:`, response.status, response.statusText);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update shopping item: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    console.log(`[API] Response Data:`, data);
    return data;
  } catch (err) {
    console.error(`[API] Update Error:`, err);
    throw err;
  }
};

/**
 * Delete a shopping list item
 */
export const deleteShoppingListItem = async (id) => {
  try {
    console.log(`[API] DELETE ${API_URL}/shopping-list/${id}`);
    const response = await fetch(`${API_URL}/shopping-list/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(), // ✅ הטוקן מוזרק כאן
    });
    console.log(`[API] Response Status:`, response.status, response.statusText);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to delete shopping item: ${response.status} ${errorText}`);
    }
    
    return response.status === 204 ? null : response.json();
  } catch (err) {
    console.error(`[API] Delete Error:`, err);
    throw err;
  }
};
// const API_URL = 'http://localhost:8080/api';

// /**
//  * Fetch all shopping list items
//  */
// export const fetchShoppingList = async () => {
//   try {
//     console.log(`[API] GET ${API_URL}/shopping-list`);
//     const response = await fetch(`${API_URL}/shopping-list`, {
//       method: 'GET',
//       headers: { 'Content-Type': 'application/json' },
//     });
//     console.log(`[API] Response Status:`, response.status, response.statusText);
    
//     if (!response.ok) {
//       const errorText = await response.text();
//       throw new Error(`Failed to fetch shopping list: ${response.status} ${errorText}`);
//     }
    
//     const data = await response.json();
//     console.log(`[API] Response Data:`, data);
//     return data;
//   } catch (err) {
//     console.error(`[API] Fetch Error:`, err);
//     throw err;
//   }
// };

// /**
//  * Create a new shopping list item
//  */
// export const createShoppingListItem = async (itemData) => {
//   try {
//     console.log(`[API] POST ${API_URL}/shopping-list`, itemData);
//     const response = await fetch(`${API_URL}/shopping-list`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(itemData),
//     });
//     console.log(`[API] Response Status:`, response.status, response.statusText);
    
//     if (!response.ok) {
//       const errorText = await response.text();
//       throw new Error(`Failed to create shopping item: ${response.status} ${errorText}`);
//     }
    
//     const data = await response.json();
//     console.log(`[API] Response Data:`, data);
//     return data;
//   } catch (err) {
//     console.error(`[API] Create Error:`, err);
//     throw err;
//   }
// };

// /**
//  * Update a shopping list item (mark as purchased, etc.)
//  */
// export const updateShoppingListItem = async (id, itemData) => {
//   try {
//     console.log(`[API] PUT ${API_URL}/shopping-list/${id}`, itemData);
//     const response = await fetch(`${API_URL}/shopping-list/${id}`, {
//       method: 'PUT',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(itemData),
//     });
//     console.log(`[API] Response Status:`, response.status, response.statusText);
    
//     if (!response.ok) {
//       const errorText = await response.text();
//       throw new Error(`Failed to update shopping item: ${response.status} ${errorText}`);
//     }
    
//     const data = await response.json();
//     console.log(`[API] Response Data:`, data);
//     return data;
//   } catch (err) {
//     console.error(`[API] Update Error:`, err);
//     throw err;
//   }
// };

// /**
//  * Delete a shopping list item
//  */
// export const deleteShoppingListItem = async (id) => {
//   try {
//     console.log(`[API] DELETE ${API_URL}/shopping-list/${id}`);
//     const response = await fetch(`${API_URL}/shopping-list/${id}`, {
//       method: 'DELETE',
//       headers: { 'Content-Type': 'application/json' },
//     });
//     console.log(`[API] Response Status:`, response.status, response.statusText);
    
//     if (!response.ok) {
//       const errorText = await response.text();
//       throw new Error(`Failed to delete shopping item: ${response.status} ${errorText}`);
//     }
    
//     return response.status === 204 ? null : response.json();
//   } catch (err) {
//     console.error(`[API] Delete Error:`, err);
//     throw err;
//   }
// };
