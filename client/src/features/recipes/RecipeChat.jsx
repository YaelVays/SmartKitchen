// src/features/recipes/RecipeChat.jsx
// צ'אט עם "השף החכם": מבקשים מתכון -> ה-AI המקומי מציע לפי המלאי -> "אהבתי" שומר ומעדכן את רשימת הקניות
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  ChefHat, Send, Sparkles, Trash2, Clock, CheckCircle2, ShoppingCart,
  RotateCcw, Heart, BookOpen, Loader2, Info, AlertCircle, AlertTriangle,
} from 'lucide-react';
import { askChef, saveAiRecipe } from '../../services/recipeService';
import { logout } from '../auth/authSlice';
import {
  chatAdd, chatPatch, chatSending, chatReset, upsertRecipe,
} from './recipeSlice';
import { IngredientPill, MatchBar, StepsList } from './RecipeParts';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const QUICK_REQUESTS = [
  'מה אפשר להכין עם מה שיש לי במקרר?',
  'ארוחת ערב מהירה',
  'קינוח בלי אפייה',
  'משהו בריא וקל',
  'לנצל מוצרים שעומדים לפוג',
  'מתכון טבעוני',
  'ארוחת בוקר מושקעת',
  'מתכון איטלקי',
];

const WELCOME =
  'היי! אני השף החכם 👨‍🍳 ספר לי מה בא לך לבשל - סוג מנה, סגנון מטבח או מצרך מרכזי - ' +
  'ואציע מתכון שמתאים למה שיש לך במקרר. אם תאהב אותו, אשמור אותו במאגר ואוסיף את המצרכים החסרים לרשימת הקניות.';

function ChefAvatar() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-sky-300 shadow-sm">
      <ChefHat size={20} />
    </div>
  );
}

function TextBubble({ children, tone = 'plain' }) {
  const styles = {
    plain: 'border-slate-200 bg-white text-slate-700',
    warn: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-red-200 bg-red-50 text-red-800',
  };
  const Icon = tone === 'error' ? AlertCircle : tone === 'warn' ? Info : null;
  return (
    <div className="chef-fade-in flex items-start gap-3">
      <ChefAvatar />
      <div className={`max-w-[85%] rounded-3xl rounded-tr-lg border px-5 py-3.5 text-sm leading-7 shadow-sm ${styles[tone]}`}>
        <div className="flex items-start gap-2.5">
          {Icon && <Icon size={18} className="mt-1 shrink-0" />}
          <p>{children}</p>
        </div>
      </div>
    </div>
  );
}

function UserBubble({ text }) {
  return (
    <div className="chef-fade-in flex justify-start">
      <div className="max-w-[80%] rounded-3xl rounded-tr-lg bg-sky-500 px-5 py-3 text-sm font-medium leading-7 text-white shadow-sm">
        {text}
      </div>
    </div>
  );
}

function ThinkingBubble() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="chef-fade-in flex items-start gap-3">
      <ChefAvatar />
      <div className="rounded-3xl rounded-tr-lg border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="chef-dot h-2.5 w-2.5 rounded-full bg-sky-400"
                style={{ animationDelay: `${i * 0.16}s` }}
              />
            ))}
          </span>
          <span className="text-sm font-semibold text-slate-600">השף חושב על מתכון...</span>
          <span className="text-xs text-slate-400">{seconds}ש'</span>
        </div>
        {seconds >= 12 && (
          <p className="mt-2 text-xs text-slate-400">
            השף מבין את הבקשה, מחפש במאגר, יוצר מתכון משלו ומשווה ביניהם - זה יכול לקחת עד כמה דקות (ה-AI רץ מקומית על המחשב שלך).
          </p>
        )}
      </div>
    </div>
  );
}

function RecipeBubble({ msg, busy, onSave, onDismiss, onOpenLibrary, onGoShopping }) {
  const { draft, status, saved, saveError } = msg;
  const ingredients = draft.ingredients || [];
  const missing = ingredients.filter((i) => !i.available || !i.enough);
  const dismissed = status === 'dismissed';

  return (
    <div className="chef-fade-in flex items-start gap-3">
      <ChefAvatar />
      <div
        className={`w-full max-w-3xl overflow-hidden rounded-3xl rounded-tr-lg border bg-white shadow-sm transition ${
          dismissed ? 'border-slate-200 opacity-60' : 'border-sky-200'
        }`}
      >
        {/* כותרת המתכון */}
        <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-600">הצעת השף</p>
                {draft.source === 'database' ? (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">📚 מתכון מהמאגר</span>
                ) : draft.source === 'ai' ? (
                  <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700">✨ נוצר ע"י AI</span>
                ) : null}
                {draft.kosherType && (
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      draft.kosherType === 'בשרי'
                        ? 'bg-red-50 text-red-700'
                        : draft.kosherType === 'חלבי'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {draft.kosherType}
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-xl font-black text-slate-900">{draft.name}</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700">
              <Clock size={14} /> {draft.preparationTime} דקות
            </span>
          </div>
          {draft.description && <p className="mt-2 text-sm leading-7 text-slate-600">{draft.description}</p>}
          {draft.selectionNote && (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900">
              <Sparkles size={16} className="mt-1 shrink-0" />
              <span>{draft.selectionNote}</span>
            </p>
          )}
          {draft.adaptations?.length > 0 && (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
              <RotateCcw size={16} className="mt-1 shrink-0" />
              <span>
                <strong>הותאם עבורך:</strong> {draft.adaptations.join(' · ')}
              </span>
            </p>
          )}
          <div className="mt-4">
            <MatchBar value={draft.matchPercentage} />
          </div>
        </div>

        <div className="space-y-6 px-6 py-5">
          <section>
            <h4 className="mb-3 text-sm font-extrabold text-slate-900">
              מצרכים
              {missing.length > 0 && (
                <span className="mr-2 text-xs font-semibold text-orange-600">· חסרים {missing.length}</span>
              )}
            </h4>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {ingredients.map((ing) => (
                <IngredientPill key={ing.name} ing={ing} />
              ))}
            </div>
          </section>

          <section>
            <h4 className="mb-3 text-sm font-extrabold text-slate-900">הוראות הכנה</h4>
            <StepsList instructions={draft.instructions} />
          </section>

          {/* פעולות */}
          {status === 'pending' || status === 'saving' ? (
            <div className="space-y-3 border-t border-slate-100 pt-5">
              {missing.length > 0 ? (
                <p className="flex items-start gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-800">
                  <ShoppingCart size={17} className="mt-0.5 shrink-0" />
                  <span>
                    אם תאהב את המתכון, {missing.length === 1 ? 'המצרך החסר' : `${missing.length} המצרכים החסרים`} ({missing.map((i) => i.name).join(', ')})
                    {' '}יתווספו אוטומטית לרשימת הקניות.
                  </span>
                </p>
              ) : (
                <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  <CheckCircle2 size={17} className="shrink-0" /> כל המצרכים כבר במלאי - אפשר להתחיל לבשל!
                </p>
              )}
              {saveError && (
                <p className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertTriangle size={17} className="mt-0.5 shrink-0" /> {saveError}
                </p>
              )}
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => onSave(msg)}
                  disabled={status === 'saving' || busy}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {status === 'saving' ? <Loader2 size={17} className="animate-spin" /> : <Heart size={17} />}
                  {status === 'saving' ? 'שומר...' : 'אהבתי - שמור במאגר'}
                </button>
                <button
                  onClick={() => onDismiss(msg)}
                  disabled={status === 'saving' || busy}
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RotateCcw size={17} /> לא מתאים - הצע אחר
                </button>
              </div>
            </div>
          ) : status === 'saved' ? (
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900">
                <p className="flex items-center gap-2 font-extrabold">
                  <CheckCircle2 size={18} /> המתכון נשמר במאגר המתכונים
                </p>
                <p className="mt-1.5 leading-7">
                  {saved?.shoppingAdded?.length > 0
                    ? `נוספו לרשימת הקניות: ${saved.shoppingAdded.join(', ')}.`
                    : missing.length > 0
                      ? 'המצרכים החסרים כבר מופיעים ברשימת הקניות.'
                      : 'כל המצרכים כבר במלאי - לא היה צורך להוסיף לרשימת הקניות.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={onGoShopping}
                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
                >
                  <ShoppingCart size={16} /> לרשימת הקניות
                </button>
                <button
                  onClick={onOpenLibrary}
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  <BookOpen size={16} /> פתח במאגר
                </button>
              </div>
            </div>
          ) : (
            <p className="border-t border-slate-100 pt-4 text-sm text-slate-400">דילגת על המתכון הזה.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RecipeChat({ prefill, onPrefillUsed, onOpenLibrary }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { messages, sending } = useSelector((s) => s.recipes.chat);
  const libraryRecipes = useSelector((s) => s.recipes.recipes);
  const aiStatus = useSelector((s) => s.recipes.aiStatus);

  const [input, setInput] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  // מילוי תיבת הכתיבה מבחוץ (למשל מחיפוש במאגר שלא החזיר תוצאות)
  useEffect(() => {
    if (prefill) {
      setInput(prefill);
      onPrefillUsed?.();
      inputRef.current?.focus();
    }
  }, [prefill, onPrefillUsed]);

  // גלילה אוטומטית להודעה האחרונה
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  // התאמת גובה תיבת הכתיבה
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const excludeNames = useMemo(() => {
    const names = messages.filter((m) => m.kind === 'recipe').map((m) => m.draft.name);
    libraryRecipes.slice(0, 15).forEach((r) => names.push(r.name));
    return [...new Set(names)].slice(-25);
  }, [messages, libraryRecipes]);

  const handleFailure = (err) => {
    if (err?.status === 401) dispatch(logout());
  };

  const ask = async (text) => {
    dispatch(chatSending(true));
    try {
      const draft = await askChef(text, excludeNames);
      if (draft && draft.recipeRequest === false) {
        dispatch(chatAdd({
          id: uid(), role: 'assistant', kind: 'text', tone: 'warn',
          text: draft.message || 'לא ביקשת מתכון, ולכן אין באפשרותי לעזור לך בנושא הזה.',
        }));
      } else {
        dispatch(chatAdd({
          id: uid(), role: 'assistant', kind: 'recipe', draft, request: text,
          status: 'pending', saved: null, saveError: null,
        }));
      }
    } catch (err) {
      handleFailure(err);
      dispatch(chatAdd({
        id: uid(), role: 'assistant', kind: 'text', tone: 'error',
        text: err?.message || 'משהו השתבש בפנייה לשף החכם. נסה שוב.',
      }));
    } finally {
      dispatch(chatSending(false));
    }
  };

  const send = (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;
    setInput('');
    dispatch(chatAdd({ id: uid(), role: 'user', kind: 'text', text }));
    ask(text);
  };

  const handleSave = async (msg) => {
    dispatch(chatPatch({ id: msg.id, patch: { status: 'saving', saveError: null } }));
    try {
      const saved = await saveAiRecipe(msg.draft);
      dispatch(upsertRecipe(saved));
      dispatch(chatPatch({ id: msg.id, patch: { status: 'saved', saved } }));
    } catch (err) {
      handleFailure(err);
      dispatch(chatPatch({
        id: msg.id,
        patch: { status: 'pending', saveError: err?.message || 'שמירת המתכון נכשלה. נסה שוב.' },
      }));
    }
  };

  const handleDismiss = (msg) => {
    dispatch(chatPatch({ id: msg.id, patch: { status: 'dismissed' } }));
    dispatch(chatAdd({ id: uid(), role: 'user', kind: 'text', text: 'לא מתאים לי, הצע לי משהו אחר' }));
    ask(`${msg.request}. הצע מתכון שונה מהקודמים.`);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const aiProblem = aiStatus && (!aiStatus.available || !aiStatus.modelInstalled);

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* כותרת הצ'אט */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-sky-300">
            <Sparkles size={21} />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">השף החכם</h2>
            <p className="text-xs text-slate-500">מציע מתכונים לפי המלאי שלך · רץ מקומית עם Ollama</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => dispatch(chatReset())}
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <Trash2 size={16} /> נקה שיחה
          </button>
        )}
      </div>

      {aiProblem && (
        <div className="flex items-start gap-2.5 border-b border-amber-200 bg-amber-50 px-6 py-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>{aiStatus.message || 'ה-AI המקומי לא זמין כרגע.'}</span>
        </div>
      )}

      {/* הודעות */}
      <div className="space-y-5 overflow-y-auto bg-slate-50/60 px-5 py-6" style={{ height: 'min(62vh, 640px)', minHeight: 360 }}>
        <TextBubble>{WELCOME}</TextBubble>

        {messages.length === 0 && (
          <div className="chef-fade-in pr-[3.25rem]">
            <p className="mb-2.5 text-xs font-bold text-slate-400">נסה למשל:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_REQUESTS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  disabled={sending}
                  className="rounded-full border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => {
          if (m.role === 'user') return <UserBubble key={m.id} text={m.text} />;
          if (m.kind === 'recipe') {
            return (
              <RecipeBubble
                key={m.id}
                msg={m}
                busy={sending}
                onSave={handleSave}
                onDismiss={handleDismiss}
                onOpenLibrary={onOpenLibrary}
                onGoShopping={() => navigate('/shopping')}
              />
            );
          }
          return <TextBubble key={m.id} tone={m.tone}>{m.text}</TextBubble>;
        })}

        {sending && <ThinkingBubble />}
        <div ref={endRef} />
      </div>

      {/* תיבת כתיבה */}
      <div className="border-t border-slate-100 bg-white px-5 py-4">
        <div className="flex items-end gap-3">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={sending}
            maxLength={500}
            placeholder="מה בא לך לבשל? למשל: ארוחת ערב קלה עם עוף וירקות..."
            className="max-h-36 min-h-[3.1rem] flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 disabled:opacity-60"
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || sending}
            aria-label="שלח"
            className="flex h-[3.1rem] w-[3.1rem] shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-sm transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} className="-scale-x-100" />}
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-400">Enter לשליחה · Shift+Enter לשורה חדשה</p>
      </div>
    </div>
  );
}
