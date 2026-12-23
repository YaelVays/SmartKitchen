// src/features/recipes/RecipeParts.jsx
// רכיבי עזר משותפים לעמוד המתכונים: יחידות, שלבי הכנה, מד התאמה ותגיות מצרכים
import { CheckCircle2, ShoppingCart, AlertTriangle } from 'lucide-react';

export const UNIT_LABELS = {
  g: 'גרם',
  kg: 'ק"ג',
  ml: 'מ"ל',
  l: 'ליטר',
  unit: 'יח\'',
  box: 'קופסה',
  package: 'חבילה',
  small: 'כמות קטנה',
};

export function unitLabel(unit) {
  if (!unit) return '';
  return UNIT_LABELS[unit] || unit;
}

export function formatQty(value) {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/** מפצל טקסט הוראות לשלבים נקיים (בלי המספור המקורי) */
export function splitSteps(instructions) {
  if (!instructions) return [];
  let lines = String(instructions)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // המודל לפעמים מחזיר הכל בשורה אחת: "1. ... 2. ... 3. ..."
  if (lines.length === 1 && /\d+[.)]\s/.test(lines[0])) {
    const parts = lines[0].split(/\s*(?=\b\d+[.)]\s)/).map((l) => l.trim()).filter(Boolean);
    if (parts.length > 1) lines = parts;
  }
  return lines
    .map((l) => l.replace(/^\d+[.)]\s*/, '').trim())
    .filter((l) => l.length > 1 && !/^\d+$/.test(l));
}

export function matchTone(percentage) {
  const p = Number(percentage) || 0;
  if (p >= 100) return { label: 'מוכן להכנה', color: '#16a34a', soft: '#dcfce7', bar: '#22c55e' };
  if (p >= 60) return { label: 'כמעט מוכן', color: '#0284c7', soft: '#e0f2fe', bar: '#36D1F0' };
  if (p >= 30) return { label: 'חסרים כמה מצרכים', color: '#b45309', soft: '#fef3c7', bar: '#FFB347' };
  return { label: 'חסרים הרבה מצרכים', color: '#dc2626', soft: '#fee2e2', bar: '#FF6B6B' };
}

/** מד התאמה למלאי */
export function MatchBar({ value, showLabel = true }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const tone = matchTone(pct);
  return (
    <div>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          <span style={{ color: tone.color }}>{tone.label}</span>
          <span className="text-slate-500">{pct}% מהמצרכים במלאי</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: tone.bar }}
        />
      </div>
    </div>
  );
}

/** שורת מצרך עם סימון מצב מול המלאי: במלאי / כמות חלקית / חסר */
export function IngredientPill({ ing, compact = false }) {
  const qty = formatQty(ing.quantity);
  const amount = qty && Number(ing.quantity) > 0 ? `${qty} ${unitLabel(ing.unit)}`.trim() : '';

  let style;
  let Icon;
  let note = '';
  if (ing.available && ing.enough) {
    style = 'border-emerald-200 bg-emerald-50 text-emerald-800';
    Icon = CheckCircle2;
    note = ing.inStockQuantity != null ? `במלאי: ${formatQty(ing.inStockQuantity)} ${unitLabel(ing.inStockUnit)}`.trim() : 'במלאי';
  } else if (ing.available) {
    style = 'border-amber-200 bg-amber-50 text-amber-800';
    Icon = AlertTriangle;
    note = `במלאי רק ${formatQty(ing.inStockQuantity)} ${unitLabel(ing.inStockUnit)}`.trim();
  } else {
    style = 'border-orange-200 bg-orange-50 text-orange-800';
    Icon = ShoppingCart;
    note = 'חסר במלאי';
  }

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${style}`}>
        <Icon size={13} />
        {ing.name}
      </span>
    );
  }

  return (
    <div className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${style}`}>
      <div className="flex min-w-0 items-center gap-2">
        <Icon size={17} className="shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{ing.name}</p>
          <p className="text-xs opacity-80">{note}</p>
        </div>
      </div>
      {amount && <span className="shrink-0 text-sm font-extrabold">{amount}</span>}
    </div>
  );
}

/** הוראות הכנה כרשימה ממוספרת */
export function StepsList({ instructions }) {
  const steps = splitSteps(instructions);
  if (steps.length === 0) return null;
  return (
    <ol className="space-y-2.5">
      {steps.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
            {i + 1}
          </span>
          <p className="text-sm leading-7 text-slate-700">{step}</p>
        </li>
      ))}
    </ol>
  );
}
