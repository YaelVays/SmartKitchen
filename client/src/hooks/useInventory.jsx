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
// // src/hooks/useInventory.jsx
// import { useCallback, useEffect, useState, useRef } from 'react';
// import { fetchInventory, deleteInventoryItem } from '../services/inventoryService';

// /**
//  * Hook לניהול מלאי המקרר.
//  *
//  * תיקונים:
//  * 1. מחיקה: עדכון אופטימי + reload אחרי מחיקה מוצלחת (ולא loading שגורם לשגיאה)
//  * 2. שגיאות: מוחזרות בתור string לתצוגה בחלון קופץ
//  */
// export function useInventory() {
//   const [products, setProducts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const abortControllerRef = useRef(null);

//   const loadInventory = useCallback(async (signal) => {
//     setLoading(true);
//     setError(null);

//     try {
//       const data = await fetchInventory(signal);
//       setProducts(Array.isArray(data) ? data : []);
//     } catch (err) {
//       if (err.name === 'AbortError') return;
//       setError(translateServerError(err.message));
//       setProducts([]);
//     } finally {
//       if (!signal?.aborted) {
//         setLoading(false);
//       }
//     }
//   }, []);

//   const reload = useCallback(() => {
//     if (abortControllerRef.current) {
//       abortControllerRef.current.abort();
//     }
//     const controller = new AbortController();
//     abortControllerRef.current = controller;
//     loadInventory(controller.signal);
//   }, [loadInventory]);

//   /**
//    * מחיקת פריט:
//    * 1. מסיר מיד מהתצוגה (Optimistic Update)
//    * 2. שולח DELETE לשרת
//    * 3. אם הצליח – מרענן מהשרת לוודא עקביות
//    * 4. אם נכשל – מחזיר את הפריט ומדווח שגיאה
//    */
//   const removeItem = useCallback(
//     async (id) => {
//       setError(null);

//       // גיבוי המצב הנוכחי
//       const previousProducts = [...products];

//       // הסרה מיידית מהתצוגה
//       setProducts((prev) => prev.filter((item) => (item.id ?? item._id) !== id));

//       try {
//         await deleteInventoryItem(id);
//         // רענון שקט מהשרת (ללא loading) לוודא עקביות
//         const controller = new AbortController();
//         abortControllerRef.current = controller;
//         const data = await fetchInventory(controller.signal);
//         if (!controller.signal.aborted) {
//           setProducts(Array.isArray(data) ? data : []);
//         }
//       } catch (err) {
//         if (err.name === 'AbortError') return;
//         // שחזור המצב במקרה של כישלון
//         setProducts(previousProducts);
//         setError(translateServerError(err.message) || 'שגיאה במחיקת המוצר. הפריט לא הוסר.');
//       }
//     },
//     [products]
//   );

//   useEffect(() => {
//     const controller = new AbortController();
//     abortControllerRef.current = controller;
//     loadInventory(controller.signal);
//     return () => controller.abort();
//   }, [loadInventory]);

//   return { products, loading, error, reload, removeItem, clearError: () => setError(null) };
// }

// // תרגום שגיאות שרת לעברית ברורה
// function translateServerError(msg) {
//   if (!msg) return 'שגיאה לא ידועה';
//   const lower = msg.toLowerCase();
//   if (lower.includes('not found')) return 'הפריט לא נמצא במערכת.';
//   if (lower.includes('unauthorized') || lower.includes('403')) return 'אין לך הרשאה לבצע פעולה זו.';
//   if (lower.includes('network') || lower.includes('failed to fetch')) return 'לא ניתן להתחבר לשרת. בדוק חיבור אינטרנט.';
//   if (lower.includes('500')) return 'שגיאה פנימית בשרת. נסה שוב מאוחר יותר.';
//   return msg;
// }