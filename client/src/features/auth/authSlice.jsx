import { createSlice } from '@reduxjs/toolkit';

// משחזר התחברות קיימת מהטוקן השמור (כך רענון הדף לא מנתק את המשתמש)
function readStoredUser() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(decodeURIComponent(escape(atob(padded))));

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      return null;
    }
    if (!payload.sub || !payload.role) return null;
    return { username: payload.sub, role: payload.role };
  } catch {
    localStorage.removeItem('token');
    return null;
  }
}

const storedUser = readStoredUser();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: storedUser, // { username, role }
    isAuthenticated: !!storedUser,
  },
  reducers: {
    loginSuccess: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      localStorage.removeItem('token');
    },
  },
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
