import { createSlice } from '@reduxjs/toolkit';
import { logout } from '../auth/authSlice';

const emptyChat = () => ({ messages: [], sending: false });

const recipeSlice = createSlice({
  name: 'recipes',
  initialState: {
    recipes: [],
    loading: false,
    error: null,
    aiStatus: null, // { available, modelInstalled, model, message }
    chat: emptyChat(),
  },
  reducers: {
    setRecipes: (state, action) => {
      state.recipes = Array.isArray(action.payload) ? action.payload : [];
      state.loading = false;
      state.error = null;
    },
    addRecipe: (state, action) => {
      state.recipes.unshift(action.payload);
    },
    // מוסיף מתכון חדש או מחליף קיים (לפי id)
    upsertRecipe: (state, action) => {
      const incoming = action.payload;
      const index = state.recipes.findIndex((r) => r.id === incoming.id);
      if (index >= 0) state.recipes[index] = incoming;
      else state.recipes.unshift(incoming);
    },
    removeRecipe: (state, action) => {
      state.recipes = state.recipes.filter((r) => r.id !== action.payload);
    },
    setLoading: (state, action) => { state.loading = action.payload; },
    setError: (state, action) => { state.error = action.payload; state.loading = false; },
    clearError: (state) => { state.error = null; },
    setAiStatus: (state, action) => { state.aiStatus = action.payload; },

    // ── צ'אט עם השף החכם (נשמר ב-Redux כדי שלא יאבד במעבר בין עמודים) ──
    chatAdd: (state, action) => { state.chat.messages.push(action.payload); },
    chatPatch: (state, action) => {
      const { id, patch } = action.payload;
      const message = state.chat.messages.find((m) => m.id === id);
      if (message) Object.assign(message, patch);
    },
    chatSending: (state, action) => { state.chat.sending = action.payload; },
    chatReset: (state) => { state.chat = emptyChat(); },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, (state) => {
      state.recipes = [];
      state.loading = false;
      state.error = null;
      state.aiStatus = null;
      state.chat = emptyChat();
    });
  },
});

export const {
  setRecipes, addRecipe, upsertRecipe, removeRecipe, setLoading, setError, clearError,
  setAiStatus, chatAdd, chatPatch, chatSending, chatReset,
} = recipeSlice.actions;
export default recipeSlice.reducer;
