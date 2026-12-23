// src/features/recipes/RecipeDetailsDialog.jsx
import { Dialog, DialogContent, IconButton } from '@mui/material';
import { Clock, X, CheckCircle2, ChefHat } from 'lucide-react';
import { IngredientPill, MatchBar, StepsList } from './RecipeParts';

export default function RecipeDetailsDialog({ recipe, open, onClose, onPrepare }) {
  if (!recipe) return null;
  const ingredients = recipe.ingredients || [];
  const missingCount = ingredients.filter((i) => !i.available || !i.enough).length;

  return (
    <Dialog
      open={!!open}
      onClose={onClose}
      dir="rtl"
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: { borderRadius: '28px' } }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* כותרת */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-950 px-7 py-6 text-white">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">מתכון</p>
            <h2 className="mt-2 text-2xl font-black">{recipe.name}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1.5 text-sky-300">
                <Clock size={14} /> {recipe.preparationTime || '-'} דקות
              </span>
              {recipe.prepared && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1.5 text-emerald-300">
                  <CheckCircle2 size={14} /> הוכן
                </span>
              )}
            </div>
          </div>
          <IconButton onClick={onClose} sx={{ color: '#94a3b8' }} aria-label="סגור">
            <X size={22} />
          </IconButton>
        </div>

        <div className="space-y-7 px-7 py-6">
          {recipe.description && <p className="leading-7 text-slate-600">{recipe.description}</p>}

          <MatchBar value={recipe.matchPercentage} />

          <section>
            <h3 className="mb-3 text-lg font-extrabold text-slate-900">
              מצרכים {missingCount > 0 && <span className="text-sm font-semibold text-orange-600">· חסרים {missingCount}</span>}
            </h3>
            {ingredients.length === 0 ? (
              <p className="text-sm text-slate-400">אין פירוט מצרכים למתכון הזה.</p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {ingredients.map((ing) => (
                  <IngredientPill key={ing.name} ing={ing} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-3 text-lg font-extrabold text-slate-900">הוראות הכנה</h3>
            <StepsList instructions={recipe.instructions} />
          </section>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
            <button
              onClick={onClose}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              סגור
            </button>
            {!recipe.prepared && onPrepare && (
              <button
                onClick={() => onPrepare(recipe)}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600"
              >
                <ChefHat size={17} /> הכנתי את המתכון
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
