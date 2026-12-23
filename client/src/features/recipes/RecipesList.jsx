// src/features/recipes/RecipesList.jsx
// עמוד המתכונים (לשף בלבד): מאגר מתכונים עם חיפוש + צ'אט עם השף החכם
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { BookOpen, Sparkles, RefreshCcw, ChefHat } from 'lucide-react';
import { fetchAllRecipes, fetchAiStatus } from '../../services/recipeService';
import { logout } from '../auth/authSlice';
import { setRecipes, setAiStatus } from './recipeSlice';
import RecipeLibrary from './RecipeLibrary';
import RecipeChat from './RecipeChat';
import ErrorModal from '../../components/ErrorModal';

const STAT_TILES = [
  { key: 'total', label: 'מתכונים במאגר', bg: '#eef2ff' },
  { key: 'ready', label: 'מוכנים להכנה עכשיו', bg: '#d1fae5' },
  { key: 'missing', label: 'חסרים מצרכים', bg: '#fef9c3' },
  { key: 'prepared', label: 'כבר הוכנו', bg: '#dbeafe' },
];

function AiStatusChip({ status, onRefresh }) {
  let tone = 'bg-slate-100 text-slate-500 border-slate-200';
  let text = 'בודק את ה-AI...';
  if (status) {
    if (!status.available) {
      tone = 'bg-red-50 text-red-700 border-red-200';
      text = 'AI לא מחובר';
    } else if (!status.modelInstalled) {
      tone = 'bg-amber-50 text-amber-800 border-amber-200';
      text = `מודל חסר: ${status.model}`;
    } else {
      tone = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      text = `AI מחובר · ${status.model}`;
    }
  }
  return (
    <button
      onClick={onRefresh}
      title={status?.message || 'לחץ לבדיקה מחדש'}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition hover:opacity-80 ${tone}`}
    >
      <span className="h-2 w-2 rounded-full bg-current" />
      {text}
      <RefreshCcw size={14} />
    </button>
  );
}

export default function RecipesList() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const recipes = useSelector((state) => state.recipes.recipes);
  const aiStatus = useSelector((state) => state.recipes.aiStatus);
  const isChef = ['CHEF', 'ROLE_CHEF'].includes(
    String(user?.role ?? '').toUpperCase()
);

  const [tab, setTab] = useState('library');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [prefill, setPrefill] = useState(null);

  const loadRecipes = useCallback(async () => {
    setLoading(true);
    try {
      dispatch(setRecipes(await fetchAllRecipes()));
    } catch (err) {
      if (err?.status === 401) dispatch(logout());
      setErrorMsg(err?.message || 'שגיאה בטעינת המתכונים');
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  const checkAi = useCallback(async () => {
    dispatch(setAiStatus(null));
    try {
      dispatch(setAiStatus(await fetchAiStatus()));
    } catch {
      dispatch(setAiStatus({ available: false, modelInstalled: false, model: '', message: 'לא ניתן לבדוק את ה-AI. ודא שהשרת רץ.' }));
    }
  }, [dispatch]);

  useEffect(() => {
    if (!isChef) return;
    loadRecipes();
    checkAi();
  }, [isChef, loadRecipes, checkAi]);

  const stats = useMemo(() => {
    const ready = recipes.filter((r) => !r.prepared && (r.matchPercentage || 0) >= 100).length;
    const prepared = recipes.filter((r) => r.prepared).length;
    return { total: recipes.length, ready, missing: recipes.length - prepared - ready, prepared };
  }, [recipes]);

  const clearPrefill = useCallback(() => setPrefill(null), []);

  const goChat = (text) => {
    setPrefill(text || null);
    setTab('chat');
  };

  // רק שף מורשה (גם השרת אוכף זאת)
  if (!isChef) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm" dir="rtl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ChefHat size={26} />
        </div>
        <h2 className="text-2xl font-black text-slate-900">מתכונים</h2>
        <p className="mt-2 text-slate-500">תכונת המתכונים זמינה רק למשתמשי שף.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl" dir="rtl">
      {/* כותרת */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-800">מתכונים</h1>
          <p className="mt-1.5 text-slate-500">
            חפש במאגר המתכונים, או בקש מהשף החכם מתכון שמתאים למה שיש לך במקרר.
          </p>
        </div>
        <AiStatusChip status={aiStatus} onRefresh={checkAi} />
      </div>

      {/* סטטיסטיקה */}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {STAT_TILES.map((t) => (
          <div key={t.key} className="rounded-[20px] p-5" style={{ backgroundColor: t.bg }}>
            <p className="text-xs font-semibold text-slate-600">{t.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{loading && recipes.length === 0 ? '...' : stats[t.key]}</p>
          </div>
        ))}
      </div>

      {/* לשוניות */}
      <div className="mb-6 inline-flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {[
          { value: 'library', label: `מאגר המתכונים (${recipes.length})`, Icon: BookOpen },
          { value: 'chat', label: 'שאל את השף החכם', Icon: Sparkles },
        ].map(({ value, label, Icon }) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
              tab === value ? 'bg-slate-950 text-white shadow' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={17} className={tab === value ? 'text-sky-300' : ''} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'library' ? (
        <RecipeLibrary loading={loading} onReload={loadRecipes} onAskChef={goChat} />
      ) : (
        <RecipeChat prefill={prefill} onPrefillUsed={clearPrefill} onOpenLibrary={() => setTab('library')} />
      )}

      <ErrorModal open={!!errorMsg} message={errorMsg} onClose={() => setErrorMsg(null)} title="שגיאה במתכונים" />
    </div>
  );
}
