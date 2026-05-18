import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';

export default function MainLayout({ children }) {
  const { user } = useSelector(state => state.auth);
  const dispatch = useDispatch();

  return (
    <div className="flex h-screen bg-gray-50 font-sans" dir="rtl">
      
      {/* Sidebar כהה ומקצועי */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-2xl">
        <div className="p-6 border-b border-gray-700 text-center">
          <h1 className="text-2xl font-bold text-[#36D1F0]">Smart Fridge</h1>
        </div>
        
        <nav className="flex-1 p-4 flex flex-col gap-2">
          {/* שימוש באייקוני טקסט כדי למנוע שגיאות התקנה */}
          <div className="p-3 rounded-xl bg-slate-800 text-[#52D487] font-bold cursor-pointer">
            🏠 מסך ראשי
          </div>
          <div className="p-3 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer text-gray-300">
            📦 ניהול מלאי
          </div>
          <div className="p-3 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer text-gray-300">
            🛒 רשימת קניות
          </div>
        </nav>

        <div className="p-4 bg-slate-800 border-t border-gray-700">
          <p className="text-xs text-gray-400">גרסת מערכת 1.0</p>
        </div>
      </aside>

      {/* אזור התוכן המרכזי */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Header עליון - לפי הבקשה שלך */}
       <header className="bg-white shadow-sm p-4 border-b border-gray-200">
  <div className="flex justify-between items-center w-full">
    
    {/* צד ימין: שם מחובר וכפתור התנתקות */}
    <div className="flex items-center gap-4">
      <div className="flex flex-col items-start">
        <span className="text-xs text-gray-500">מחובר כרגע:</span>
        <span className="font-bold text-slate-800">{user?.username || 'אורח'}</span>
      </div>
      <button 
        onClick={() => dispatch(logout())}
        className="bg-red-50 text-red-600 px-4 py-1.5 rounded-lg border border-red-200 hover:bg-red-100 transition-colors text-sm font-bold flex items-center gap-2"
      >
        התנתקות 🔓
      </button>
    </div>

    {/* צד שמאל: כותרת העמוד - הזזנו לשמאל */}
    <div className="text-2xl font-black text-slate-800 tracking-tight">
     SMART FRIGE
    </div>

  </div>
</header>
        
        {/* אזור התצוגה של הדפים */}
        <section className="flex-1 overflow-y-auto p-8 bg-[#f8fafc]">
          {children}
        </section>
      </main>
    </div>
  );
}