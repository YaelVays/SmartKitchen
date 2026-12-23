// src/hooks/useShoppingList.jsx
import { useState, useCallback, useEffect, useRef } from 'react';
import * as shoppingListService from '../services/shoppingListService';

function translateError(msg) {
  if (!msg) return 'שגיאה לא ידועה';
  const lower = msg.toLowerCase();
  if (lower.includes('unauthorized') || lower.includes('403'))
    return 'אין לך הרשאה לבצע פעולה זו.';
  if (lower.includes('not found'))
    return 'הפריט לא נמצא ברשימה.';
  if (lower.includes('name is required'))
    return 'שם הפריט הוא שדה חובה.';
  if (lower.includes('quantity'))
    return 'הכמות שהוזנה אינה תקינה.';
  if (lower.includes('שף אינו רשאי לסמן'))
    return 'שף אינו רשאי לסמן פריט כנרכש – רק קונה יכול לסמן.';
  if (lower.includes('קונה אינו רשאי להסיר'))
    return 'קונה אינו רשאי להסיר סימון נרכש – רק שף יכול לבטל.';
  if (lower.includes('failed to fetch') || lower.includes('network'))
    return 'לא ניתן להתחבר לשרת. בדוק חיבור אינטרנט.';
  if (lower.includes('401'))
    return 'פג תוקף ההתחברות. יש להתחבר מחדש.';
  if (lower.includes('internal server error') || lower.includes('status 5'))
    return 'אירעה שגיאה בשרת. נסה שוב מאוחר יותר.';
  return msg;
}

export const useShoppingList = () => {
  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const abortControllerRef = useRef(null);

  const loadItems = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await shoppingListService.fetchShoppingList(signal);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(translateError(err.message));
      setItems([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    loadItems(controller.signal);
    return () => controller.abort();
  }, [loadItems]);

  const reload = useCallback(() => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    loadItems(controller.signal);
  }, [loadItems]);

  const addItem = useCallback(async (itemData) => {
    setError(null);
    try {
      const newItem = await shoppingListService.createShoppingListItem(itemData);
      // אם המוצר כבר היה ברשימה כ"נרכש", השרת מחזיר את אותה שורה במצב "לרכישה" –
      // לכן מסירים קודם את הגרסה הישנה שלה כדי שלא תופיע פעמיים
      setItems((prev) => [newItem, ...prev.filter((item) => item.id !== newItem.id)]);
      return newItem;
    } catch (err) {
      setError(translateError(err.message));
      throw err;
    }
  }, []);

  const updateItem = useCallback(async (id, itemData) => {
    setError(null);
    try {
      const updated = await shoppingListService.updateShoppingListItem(id, itemData);
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return updated;
    } catch (err) {
      setError(translateError(err.message));
      throw err;
    }
  }, []);

  const removeItem = useCallback(async (id) => {
    setError(null);
    const previousItems = [...items];
    setItems((prev) => prev.filter((item) => item.id !== id));
    try {
      await shoppingListService.deleteShoppingListItem(id);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setItems(previousItems);
      setError(translateError(err.message));
      throw err;
    }
  }, [items]);

  /**
   * סימון פריט כנרכש: השרת מכניס אותו למלאי, והפריט נשאר ברשימה מסומן "נרכש"
   * (הקונה מסיר אותו כשירצה; השף יכול להחזיר אותו למצב "לרכישה").
   * classification אופציונלי: { category, storageType, expiryDate }.
   */
  const purchaseItem = useCallback(async (id, classification) => {
    setError(null);
    try {
      const updated = await shoppingListService.purchaseShoppingListItem(id, classification);
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setError(translateError(err.message));
      throw err;
    }
  }, []);

  /**
   * בדיקה מוקדמת לפני סימון כנרכש: האם המוצר כבר במלאי, האם נדרש סיווג, ומה המילון מציע.
   */
  const previewPurchase = useCallback(async (id) => {
    setError(null);
    try {
      return await shoppingListService.previewPurchase(id);
    } catch (err) {
      setError(translateError(err.message));
      throw err;
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    items, loading, error,
    addItem, updateItem, previewPurchase, purchaseItem, removeItem,
    reload, clearError,
  };
};


// import { useState, useCallback, useEffect, useRef } from 'react';
// import * as shoppingListService from '../services/shoppingListService';

// export const useShoppingList = () => {
//   const [items, setItems] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);

//   // שמירת רפרנס לקונטרולר הנוכחי לניהול וביטול קריאות רשת פעילות
//   const abortControllerRef = useRef(null);

//   // טעינת פריטים עם תמיכה ב-Signal לביטול קריאות
//   const loadItems = useCallback(async (signal) => {
//     setLoading(true);
//     setError(null);
//     try {
//       console.log('Fetching shopping list...');
//       const data = await shoppingListService.fetchShoppingList(signal);
//       console.log('Shopping list fetched:', data);
//       setItems(Array.isArray(data) ? data : []);
//     } catch (err) {
//       // אם השגיאה נגרמה כתוצאה מביטול יזום, נעצור בשקט
//       if (err.name === 'AbortError') {
//         return;
//       }
//       const errorMsg = err.message || 'Failed to load shopping list';
//       console.error('Error loading shopping list:', errorMsg, err);
//       setError(errorMsg);
//       setItems([]);
//     } finally {
//       // נכבה את מצב הטעינה רק אם הקריאה הזו לא בוטלה
//       if (!signal?.aborted) {
//         setLoading(false);
//       }
//     }
//   }, []);

//   // טעינה ראשונית בעת עליית הרכיב (Mount)
//   useEffect(() => {
//     const controller = new AbortController();
//     abortControllerRef.current = controller;

//     loadItems(controller.signal);

//     // פונקציית ניקוי לביטול הקריאה במידה והרכיב יורד מהמסך
//     return () => {
//       controller.abort();
//     };
//   }, [loadItems]);

//   // פונקציית רענון חכמה המבטלת קריאות קודמות שעדיין רצות
//   const reload = useCallback(() => {
//     if (abortControllerRef.current) {
//       abortControllerRef.current.abort();
//     }
//     const controller = new AbortController();
//     abortControllerRef.current = controller;

//     loadItems(controller.signal);
//   }, [loadItems]);

//   // הוספת פריט לרשימה
//   const addItem = useCallback(async (itemData) => {
//     setError(null);
//     try {
//       console.log('Adding item:', itemData);
//       const newItem = await shoppingListService.createShoppingListItem(itemData);
//       console.log('Item added successfully:', newItem);
//       setItems((prev) => [newItem, ...prev]);
//       return newItem;
//     } catch (err) {
//       const errorMsg = err.message || 'Failed to add item';
//       console.error('Error adding item:', errorMsg, err);
//       setError(errorMsg);
//       throw err;
//     }
//   }, []);

//   // עדכון פריט קיים (למשל סימון כנרכש)
//   const updateItem = useCallback(async (id, itemData) => {
//     setError(null);
//     try {
//       console.log('Updating item:', id, itemData);
//       const updated = await shoppingListService.updateShoppingListItem(id, itemData);
//       console.log('Item updated successfully:', updated);
//       setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
//       return updated;
//     } catch (err) {
//       const errorMsg = err.message || 'Failed to update item';
//       console.error('Error updating item:', errorMsg, err);
//       setError(errorMsg);
//       throw err;
//     }
//   }, []);

//   // מחיקת פריט באמצעות עדכון אופטימי (Optimistic Update)
//   const removeItem = useCallback(async (id) => {
//     setError(null);
    
//     // 1. שמירת גיבוי של המצב הנוכחי במקרה של כישלון בשרת
//     const previousItems = items;

//     // 2. עדכון מיידי של ממשק המשתמש (חוויית שימוש מהירה ומיידית)
//     setItems((prev) => prev.filter((item) => item.id !== id));

//     try {
//       console.log('Deleting item:', id);
//       await shoppingListService.deleteShoppingListItem(id);
//       console.log('Item deleted successfully');
//     } catch (err) {
//       // 3. במידה והמחיקה נכשלה בשרת, נחזיר את המצב לקדמותו ונציג שגיאה
//       const errorMsg = err.message || 'Failed to delete item. Item restored.';
//       console.error('Error deleting item:', errorMsg, err);
//       setError(errorMsg);
//       setItems(previousItems);
//     }
//   }, [items]);

//   return { items, loading, error, addItem, updateItem, removeItem, reload };
// };
