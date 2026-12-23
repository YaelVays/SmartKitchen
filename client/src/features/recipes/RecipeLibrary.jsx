// src/features/recipes/RecipeLibrary.jsx
import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, X, Sparkles, BookOpen, Loader2 } from 'lucide-react';
import { searchRecipes, markPrepared, deleteRecipe } from '../../services/recipeService';
import { logout } from '../auth/authSlice';
import { upsertRecipe, removeRecipe } from './recipeSlice';
import RecipeCard from './RecipeCard';
import RecipeDetailsDialog from './RecipeDetailsDialog';
import ConfirmDialog from '../../components/ConfirmDialog';
import ErrorModal from '../../components/ErrorModal';
import SuccessModal from '../../components/SuccessModal';

const FILTERS = [
  { value: 'all', label: 'הכל' },
  { value: 'ready', label: '✅ מוכנים להכנה' },
  { value: 'quick', label: '⚡ עד 30 דקות' },
];

const SORTS = [
  { value: 'match', label: 'התאמה למלאי' },
  { value: 'time', label: 'זמן הכנה' },
  { value: 'newest', label: 'החדשים ראשונים' },
  { value: 'name', label: 'שם (א-ת)' },
];

export default function RecipeLibrary({ loading, onReload, onAskChef }) {
  const dispatch = useDispatch();
  const recipes = useSelector((s) => s.recipes.recipes);

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('match');
  const [selected, setSelected] = useState(null);
  const [confirm, setConfirm] = useState(null); // { type: 'prepare' | 'delete', recipe }
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleError = (err) => {
    if (err?.status === 401) dispatch(logout());
    setErrorMsg(err?.message || 'אירעה שגיאה. נסה שוב.');
  };

  // חיפוש במאגר (שם מתכון, תיאור ומצרכים) עם השהיה קצרה בזמן ההקלדה
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setSearchResults(null);
      setSearching(false);
      return undefined;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const data = await searchRecipes(q);
        if (!cancelled) setSearchResults(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) handleError(err);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // תוצאות החיפוש תמיד מוצגות בגרסה העדכנית ביותר מה-store
  const base = useMemo(() => {
    if (!searchResults) return recipes;
    const byId = new Map(recipes.map((r) => [r.id, r]));
    return searchResults.map((r) => byId.get(r.id)).filter(Boolean);
  }, [recipes, searchResults]);

  const visible = useMemo(() => {
    let list = base.filter((r) => {
      if (filter === 'ready') return !r.prepared && (r.matchPercentage || 0) >= 100;
      if (filter === 'quick') return (r.preparationTime || 0) > 0 && r.preparationTime <= 30;
      return true;
    });
    list = [...list];
    if (sort === 'match') {
      list.sort((a, b) => (b.matchPercentage || 0) - (a.matchPercentage || 0) || (b.score || 0) - (a.score || 0));
    } else if (sort === 'time') {
      list.sort((a, b) => (a.preparationTime || 999) - (b.preparationTime || 999));
    } else if (sort === 'newest') {
      list.sort((a, b) => (b.id || 0) - (a.id || 0));
    } else {
      list.sort((a, b) => String(a.name).localeCompare(String(b.name), 'he'));
    }
    return list;
  }, [base, filter, sort]);

  const askPrepare = (recipe) => setConfirm({ type: 'prepare', recipe });
  const askDelete = (recipe) => setConfirm({ type: 'delete', recipe });

  const runConfirm = async () => {
    if (!confirm) return;
    const { type, recipe } = confirm;
    setBusy(true);
    try {
      if (type === 'prepare') {
        const updated = await markPrepared(recipe.id);
        dispatch(upsertRecipe(updated));
        setSelected(null);
        setConfirm(null);
        await onReload?.(); // המלאי השתנה - מרענן את ההתאמה של כל המתכונים
        setSuccessMsg('המתכון סומן כהוכן והמצרכים ירדו מהמלאי. מצרכים שאזלו נוספו אוטומטית לרשימת הקניות.');
      } else {
        await deleteRecipe(recipe.id);
        dispatch(removeRecipe(recipe.id));
        setSelected(null);
        setConfirm(null);
      }
    } catch (err) {
      setConfirm(null);
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const prepareMissing = confirm?.type === 'prepare'
    ? (confirm.recipe.ingredients || []).filter((i) => !i.available || !i.enough).map((i) => i.name)
    : [];

  const confirmProps = confirm?.type === 'delete'
    ? {
        title: 'מחיקת מתכון',
        message: `למחוק את "${confirm.recipe.name}" מהמאגר? הפעולה אינה ניתנת לביטול.`,
        confirmLabel: 'מחק',
        tone: 'danger',
      }
    : confirm
      ? {
          title: 'סימון כהוכן',
          message: prepareMissing.length > 0
            ? `שים לב: במלאי חסרים (או לא מספיקים) ${prepareMissing.join(', ')}. סימון כהוכן יוריד מהמלאי רק את מה שקיים. להמשיך?`
            : 'סימון המתכון כהוכן יוריד מהמלאי את כל המצרכים שנדרשו. להמשיך?',
          confirmLabel: 'כן, הכנתי',
          tone: 'success',
        }
      : {};

  return (
    <div>
      {/* חיפוש וסינון */}
      <div className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search size={19} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חפש במאגר לפי שם מתכון, תיאור או מצרך..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-11 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100"
            />
            {searching ? (
              <Loader2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 animate-spin text-sky-500" />
            ) : query ? (
              <button
                onClick={() => setQuery('')}
                aria-label="נקה חיפוש"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-sky-400"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>מיון: {s.label}</option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${
                filter === f.value
                  ? 'border-sky-500 bg-sky-500 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="mr-auto text-sm font-semibold text-slate-500">
            {loading ? 'טוען...' : `מוצגים ${visible.length} מתכונים`}
          </span>
        </div>
      </div>

      {/* תוצאות */}
      {loading && recipes.length === 0 ? (
        <div className="flex justify-center py-20">
          <Loader2 size={36} className="animate-spin text-sky-500" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <BookOpen size={26} />
          </div>
          {query.trim() ? (
            <>
              <h3 className="text-lg font-extrabold text-slate-800">לא נמצא מתכון עבור "{query.trim()}"</h3>
              <p className="mt-1 text-sm text-slate-500">אפשר לבקש מהשף החכם להציע מתכון כזה לפי המלאי שלך.</p>
              <button
                onClick={() => onAskChef(query.trim())}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-sky-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-sky-600"
              >
                <Sparkles size={17} /> בקש מהשף החכם
              </button>
            </>
          ) : recipes.length === 0 ? (
            <>
              <h3 className="text-lg font-extrabold text-slate-800">המאגר עדיין ריק</h3>
              <p className="mt-1 text-sm text-slate-500">בקש מהשף החכם מתכון ושמור את המתכונים שאהבת.</p>
              <button
                onClick={() => onAskChef('')}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-sky-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-sky-600"
              >
                <Sparkles size={17} /> בוא נתחיל
              </button>
            </>
          ) : (
            <h3 className="text-lg font-extrabold text-slate-800">אין מתכונים שמתאימים לסינון הנוכחי</h3>
          )}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((r) => (
            <RecipeCard key={r.id} recipe={r} onView={setSelected} onPrepare={askPrepare} onDelete={askDelete} />
          ))}
        </div>
      )}

      <RecipeDetailsDialog
        recipe={selected ? recipes.find((r) => r.id === selected.id) || selected : null}
        open={!!selected}
        onClose={() => setSelected(null)}
        onPrepare={askPrepare}
      />

      <ConfirmDialog open={!!confirm} loading={busy} onConfirm={runConfirm} onCancel={() => setConfirm(null)} {...confirmProps} />
      <ErrorModal open={!!errorMsg} message={errorMsg} onClose={() => setErrorMsg(null)} title="שגיאה במתכונים" />
      <SuccessModal open={!!successMsg} message={successMsg} onClose={() => setSuccessMsg(null)} />
    </div>
  );
}
