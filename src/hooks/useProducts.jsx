import { useCallback, useEffect, useState, useRef } from 'react';

const API_URL = 'http://localhost:8080/items';

// פונקציית השירות לשליפת הנתונים מהשרת
async function fetchProductsFromServer(signal) {
  const token = localStorage.getItem('token');
  const response = await fetch(API_URL, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'שגיאה בטעינת המוצרים מהשרת');
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // שמירת רפרנס לקונטרולר הנוכחי כדי לאפשר ביטול קריאות רשת פעילות
  const abortControllerRef = useRef(null);

  // פונקציית הטעינה המרכזית
  const loadProducts = useCallback(async (signal) => {
    setLoading(true);
    setError(null);

    try {
      const result = await fetchProductsFromServer(signal);
      setProducts(result);
    } catch (err) {
      // אם השגיאה נגרמה כתוצאה מביטול יזום, נעצור בשקט ללא עדכון הסטייט
      if (err.name === 'AbortError') {
        return;
      }
      setError(err.message || 'שגיאה לא ידועה בטעינת המוצרים');
      setProducts([]);
    } finally {
      // מעדכנים את מצב הטעינה רק אם הקריאה הספציפית הזו לא בוטלה
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // פונקציית רענון חכמה המבטלת קריאות קודמות שעדיין רצות
  const reload = useCallback(() => {
    // במידה ויש קריאה פעילה ברקע, נבטל אותה מיד
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // יצירת קונטרולר חדש עבור הקריאה הנוכחית
    const controller = new AbortController();
    abortControllerRef.current = controller;

    loadProducts(controller.signal);
  }, [loadProducts]);

  // טעינה ראשונית של המוצרים בעת עליית הרכיב (Mount)
  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    loadProducts(controller.signal);

    // פונקציית ניקוי (Cleanup) המבטלת את הקריאה אם הרכיב יורד מהמסך
    return () => {
      controller.abort();
    };
  }, [loadProducts]);

  return {
    products,
    loading,
    error,
    reload,
  };
}




// import { useCallback, useEffect, useState } from 'react';

// const API_URL = 'http://localhost:8080/items';

// async function fetchProductsFromServer(signal) {
//   const token = localStorage.getItem('token');
//   const response = await fetch(API_URL, {
//     method: 'GET',
//     headers: {
//       'Content-Type': 'application/json',
//       ...(token ? { Authorization: `Bearer ${token}` } : {}),
//     },
//     signal,
//   });

//   if (!response.ok) {
//     const errorText = await response.text();
//     throw new Error(errorText || 'שגיאה בטעינת המוצרים מהשרת');
//   }

//   const data = await response.json();
//   return Array.isArray(data) ? data : [];
// }

// export function useProducts() {
//   const [products, setProducts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);

//   const loadProducts = useCallback(async (signal) => {
//     setLoading(true);
//     setError(null);

//     try {
//       const result = await fetchProductsFromServer(signal);
//       setProducts(result);
//     } catch (err) {
//       if (err.name === 'AbortError') {
//         return;
//       }
//       setError(err.message || 'שגיאה לא ידועה בטעינת המוצרים');
//       setProducts([]);
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     const controller = new AbortController();
//     loadProducts(controller.signal);
//     return () => controller.abort();
//   }, [loadProducts]);

//   return {
//     products,
//     loading,
//     error,
//     reload: () => {
//       const controller = new AbortController();
//       return loadProducts(controller.signal);
//     },
//   };
// }
