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
