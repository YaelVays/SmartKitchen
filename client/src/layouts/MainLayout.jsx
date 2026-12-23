import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { NavLink, useLocation } from 'react-router-dom';
import { logout } from '../features/auth/authSlice';
import { Home, ShoppingCart, Sparkles, LogOut, ChefHat, Users } from 'lucide-react';
import { fetchMyKitchen } from '../services/kitchenService';

const ROLE_LABELS = { ROLE_CHEF: 'שף', ROLE_SHOPPER: 'קונה' };

const navClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-2xl px-4 py-3 transition ${
    isActive ? 'bg-slate-800 text-sky-300 shadow-lg' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`;

export default function MainLayout({ children }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const location = useLocation();
  const [kitchenName, setKitchenName] = useState('');

  // שם המטבח של המשתמש. נבדק מחדש בכל מעבר בין מסכים: אם המשתמש הוסר
  // מהמטבח בינתיים, השרת מחזיר 401 והוא מנותק מהמערכת.
  useEffect(() => {
    let cancelled = false;
    fetchMyKitchen()
      .then((kitchen) => {
        if (!cancelled) setKitchenName(kitchen?.name || '');
      })
      .catch((err) => {
        if (!cancelled && err.status === 401) dispatch(logout());
      });
    return () => { cancelled = true; };
  }, [location.pathname, dispatch]);

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900 font-sans" dir="rtl">
      <aside className="flex w-72 min-h-screen shrink-0 flex-col bg-slate-950 text-white shadow-2xl">
        <div className="px-6 py-7 border-b border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Smart Kitchen</p>
              <h1 className="mt-3 text-3xl font-black text-white">Smart Fridge</h1>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-slate-800 text-sky-400">
              <Sparkles size={22} />
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-400">ניהול מלאי, תוקף ורשימת קניות בממשק חכם.</p>
        </div>

        <div className="px-5 py-6 space-y-3">
          {/* ניהול מלאי */}
          <NavLink to="/inventory" className={navClass}>
            <Home size={18} />
            <span className="font-semibold">ניהול מלאי</span>
          </NavLink>

          {/* רשימת קניות */}
          <NavLink to="/shopping" className={navClass}>
            <ShoppingCart size={18} />
            <span className="font-semibold">רשימת קניות</span>
          </NavLink>

          {/* מתכונים - זמין לשף בלבד, בהתאם להרשאות בשרת */}
          {user?.role === 'ROLE_CHEF' && (
            <NavLink to="/recipes" className={navClass}>
              <ChefHat size={18} />
              <span className="font-semibold">מתכונים</span>
            </NavLink>
          )}

          {/* צוות המטבח - לכל חבר במטבח */}
          <NavLink to="/team" className={navClass}>
            <Users size={18} />
            <span className="font-semibold">צוות המטבח</span>
          </NavLink>
        </div>

        <div className="mt-auto px-6 py-6 border-t border-slate-800">
          <div className="rounded-3xl bg-slate-900/80 p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">מצב מערכת</p>
            <p className="mt-2 text-sm text-slate-300">גרסה 1.0 • ממשק מודרני</p>
          </div>
          <div className="mt-5 rounded-3xl bg-slate-900/90 p-4 text-slate-300">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">מחובר בתור</p>
            <p className="mt-2 text-sm font-semibold text-white">{user?.username || 'אורח'}</p>
            {kitchenName && (
              <p className="mt-1 text-xs text-slate-400">מטבח: {kitchenName}</p>
            )}
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className="bg-white/95 border-b border-slate-200 backdrop-blur-xl px-8 py-4 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-slate-500">לוח בקרה חכם</p>
              <h2 className="mt-2 text-3xl font-black text-slate-950">
                {kitchenName ? `מטבח ${kitchenName}` : 'שליטה חכמה על המטבח שלך'}
              </h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="rounded-3xl bg-slate-100 px-4 py-3 text-right shadow-sm">
                <p className="text-xs text-slate-500">שם משתמש</p>
                <p className="mt-1 font-semibold text-slate-900">{user?.username || 'אורח'}</p>
                {user?.role && (
                  <p className="mt-2 text-xs font-medium text-slate-600 bg-slate-200 rounded-full px-2 py-1 inline-block">
                    תפקיד: {ROLE_LABELS[user.role] || user.role}
                  </p>
                )}
              </div>
              <button
                onClick={() => dispatch(logout())}
                className="inline-flex items-center gap-2 rounded-3xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <LogOut size={18} />
                התנתק
              </button>
            </div>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto p-8 bg-slate-100">
          {children}
        </section>
      </main>
    </div>
  );
}
