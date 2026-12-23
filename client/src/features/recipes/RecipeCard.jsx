// src/features/recipes/RecipeCard.jsx
import { Clock, Eye, ChefHat, Trash2, CheckCircle2, ShoppingCart } from 'lucide-react';
import { IngredientPill, MatchBar } from './RecipeParts';

export default function RecipeCard({ recipe, onView, onPrepare, onDelete }) {
  const ingredients = recipe.ingredients || [];
  const missing = ingredients.filter((i) => !i.available || !i.enough).length;
  const visible = ingredients.slice(0, 6);
  const extra = ingredients.length - visible.length;

  return (
    <article className="chef-fade-in flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-extrabold leading-snug text-slate-900">{recipe.name}</h3>
        {recipe.prepared && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 size={13} /> הוכן
          </span>
        )}
      </div>

      <p className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-sm leading-6 text-slate-500">
        {recipe.description || 'אין תיאור למתכון.'}
      </p>

      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-sky-700">
          <Clock size={13} /> {recipe.preparationTime || '-'} דק'
        </span>
        {missing > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-orange-700">
            <ShoppingCart size={13} /> חסרים {missing}
          </span>
        ) : ingredients.length > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">
            <CheckCircle2 size={13} /> הכל במלאי
          </span>
        ) : null}
      </div>

      <div className="mt-4">
        <MatchBar value={recipe.matchPercentage} />
      </div>

      {visible.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {visible.map((ing) => (
            <IngredientPill key={ing.name} ing={ing} compact />
          ))}
          {extra > 0 && (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
              +{extra} נוספים
            </span>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
        <button
          onClick={() => onView(recipe)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
        >
          <Eye size={16} /> צפה במתכון
        </button>
        {!recipe.prepared && (
          <button
            onClick={() => onPrepare(recipe)}
            title="סמן כהוכן והורד את המצרכים מהמלאי"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            <ChefHat size={16} /> הוכן
          </button>
        )}
        <button
          onClick={() => onDelete(recipe)}
          title="מחק מהמאגר"
          aria-label="מחק מתכון"
          className="inline-flex items-center justify-center rounded-2xl p-2.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  );
}
