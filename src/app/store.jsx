import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
// כאן נבצע ייבוא של ה-Slices הבאים שנבנה
import inventoryReducer from '../features/inventory/InventoryDashboard';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    // inventory: inventoryReducer,
  },
  // ה-Middleware של Redux Toolkit כבר כולל Thunk כברירת מחדל
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // מונע שגיאות בעבודה עם נתונים מורכבים במידת הצורך
    }),
});