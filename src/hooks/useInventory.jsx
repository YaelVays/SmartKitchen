// src/hooks/useInventory.jsx
import { useCallback, useEffect, useState, useRef } from 'react';
import { fetchInventory, deleteInventoryItem } from '../services/inventoryService';

/**
 * Hook לניהול מלאי המקרר.
 *
 * תיקונים:
 * 1. מחיקה: עדכון אופטימי + reload אחרי מחיקה מוצלחת (ולא loading שגורם לשגיאה)
 * 2. שגיאות: מוחזרות בתור string לתצוגה בחלון קופץ
 */
export function useInventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const loadInventory = useCallback(async (signal) => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchInventory(signal);
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(translateServerError(err.message));
      setProducts([]);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const reload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    loadInventory(controller.signal);
  }, [loadInventory]);

  /**
   * מחיקת פריט:
   * 1. מסיר מיד מהתצוגה (Optimistic Update)
   * 2. שולח DELETE לשרת
   * 3. אם הצליח – מרענן מהשרת לוודא עקביות
   * 4. אם נכשל – מחזיר את הפריט ומדווח שגיאה
   */
  const removeItem = useCallback(
    async (id) => {
      setError(null);

      // גיבוי המצב הנוכחי
      const previousProducts = [...products];

      // הסרה מיידית מהתצוגה
      setProducts((prev) => prev.filter((item) => (item.id ?? item._id) !== id));

      try {
        await deleteInventoryItem(id);
        // רענון שקט מהשרת (ללא loading) לוודא עקביות
        const controller = new AbortController();
        abortControllerRef.current = controller;
        const data = await fetchInventory(controller.signal);
        if (!controller.signal.aborted) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        // שחזור המצב במקרה של כישלון
        setProducts(previousProducts);
        setError(translateServerError(err.message) || 'שגיאה במחיקת המוצר. הפריט לא הוסר.');
      }
    },
    [products]
  );

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    loadInventory(controller.signal);
    return () => controller.abort();
  }, [loadInventory]);

  return { products, loading, error, reload, removeItem, clearError: () => setError(null) };
}

// תרגום שגיאות שרת לעברית ברורה
function translateServerError(msg) {
  if (!msg) return 'שגיאה לא ידועה';
  const lower = msg.toLowerCase();
  if (lower.includes('not found')) return 'הפריט לא נמצא במערכת.';
  if (lower.includes('unauthorized') || lower.includes('403')) return 'אין לך הרשאה לבצע פעולה זו.';
  if (lower.includes('network') || lower.includes('failed to fetch')) return 'לא ניתן להתחבר לשרת. בדוק חיבור אינטרנט.';
  if (lower.includes('500')) return 'שגיאה פנימית בשרת. נסה שוב מאוחר יותר.';
  return msg;
}

// import { useCallback, useEffect, useState, useRef } from 'react';
// import { fetchInventory, deleteInventoryItem } from '../services/inventoryService';

// export function useInventory() {
//   const [products, setProducts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
  
//   // שמירת רפרנס לקונטרולר הנוכחי כדי לאפשר ביטול קריאות מכל מקום בהוק
//   const abortControllerRef = useRef(null);

//   const loadInventory = useCallback(async (signal) => {
//     setLoading(true);
//     setError(null);

//     try {
//       const data = await fetchInventory(signal);
//       setProducts(Array.isArray(data) ? data : []);
//     } catch (err) {
//       if (err.name === 'AbortError') return;
//       setError(err.message || 'שגיאה בטעינת המלאי');
//       setProducts([]);
//     } finally {
//       // נשנה את מצב הטעינה רק אם הקריאה הזו לא בוטלה
//       if (!signal?.aborted) {
//         setLoading(false);
//       }
//     }
//   }, []);

//   // פונקציית רענון חכמה המבטלת קריאות קודמות שעדיין רצות
//   const reload = useCallback(() => {
//     if (abortControllerRef.current) {
//       abortControllerRef.current.abort();
//     }
//     const controller = new AbortController();
//     abortControllerRef.current = controller;
    
//     loadInventory(controller.signal);
//   }, [loadInventory]);

//   // מחיקת פריט באמצעות עדכון אופטימי (Optimistic Update)
//   const removeItem = useCallback(async (id) => {
//     setError(null);
    
//     // 1. שמירת גיבוי של המצב הנוכחי במקרה של כישלון
//     const previousProducts = products;

//     // 2. עדכון מיידי של ממשק המשתמש (מחיקה אופטימית)
//     setProducts((prev) => prev.filter((item) => item.id !== id));

//     try {
//       // 3. ביצוע המחיקה בפועל בשרת
//       await deleteInventoryItem(id);
//     } catch (err) {
//       // 4. אם נכשלו, נחזיר את המוצר לרשימה ונציג שגיאה
//       setError(err.message || 'שגיאה במחיקת מוצר. הפריט לא הוסר.');
//       setProducts(previousProducts);
//     }
//   }, [products]);

//   // טעינה ראשונית בעת עליית הרכיב
//   useEffect(() => {
//     const controller = new AbortController();
//     abortControllerRef.current = controller;
    
//     loadInventory(controller.signal);
    
//     return () => controller.abort();
//   }, [loadInventory]);

//   return { products, loading, error, reload, removeItem };
// }