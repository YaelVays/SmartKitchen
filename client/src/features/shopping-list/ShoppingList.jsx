// src/features/shopping-list/ShoppingList.jsx
import { useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, IconButton,
  MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material';
import { CheckCircle2, Plus, Trash2, Loader, RotateCcw, ShoppingCart } from 'lucide-react';
import { useShoppingList } from '../../hooks/useShoppingList';
import ErrorModal from '../../components/ErrorModal';
import ClassifyPurchaseDialog from './ClassifyPurchaseDialog';

const UNITS = [
  { value: 'g',       label: 'גרם (g)'      },
  { value: 'kg',      label: 'קילוגרם (kg)' },
  { value: 'ml',      label: 'מיליליטר (ml)'},
  { value: 'l',       label: 'ליטר (l)'     },
  { value: 'unit',    label: 'יחידה'         },
  { value: 'box',     label: 'קופסה'         },
  { value: 'package', label: 'חבילה'         },
];

// עיצוב אחיד לשדות בחלון ההוספה: פינות מעוגלות ורקע עדין
const dialogFieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '14px', backgroundColor: '#f8fafc' },
};

export default function ShoppingList() {
  const {
    items, loading, error,
    addItem, updateItem, previewPurchase, purchaseItem, removeItem, clearError,
  } = useShoppingList();
  const { user } = useSelector((state) => state.auth);

  const isChef    = user?.role === 'ROLE_CHEF';
  const isShopper = user?.role === 'ROLE_SHOPPER';

  const [newItemName,     setNewItemName]     = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('');
  const [newItemUnit,     setNewItemUnit]     = useState('unit');
  const [openDialog,  setOpenDialog]  = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  // הפריט שממתין לסיווג בחלון הסיווג: { item, suggestion } או null
  const [classifying,  setClassifying]  = useState(null);
  // מזהה הפריט שפעולת הרכישה שלו רצה כרגע (מונע לחיצות כפולות)
  const [purchasingId, setPurchasingId] = useState(null);

  const completedCount = useMemo(() => items.filter((i) => i.isPurchased).length, [items]);
  const pendingCount   = items.length - completedCount;

  const handleOpenDialog = () => {
    setNewItemName('');
    setNewItemQuantity('');
    setNewItemUnit('unit');
    setOpenDialog(true);
  };

  const handleAddItem = async () => {
    const trimmedName     = newItemName.trim();
    const trimmedQuantity = newItemQuantity.trim();
    if (!trimmedName || !trimmedQuantity) return;

    setSubmitting(true);
    try {
      await addItem({
        name:        trimmedName,
        quantity:    parseFloat(trimmedQuantity),
        unit:        newItemUnit,
        isPurchased: false,
      });
      setOpenDialog(false);
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * קונה מסמן כנרכש – המוצר עובר למלאי, למקום האחסון המתאים לו.
   *  • מוצר שכבר במלאי, או מוצר מוכר במילון הסיווג – נכנס מיד.
   *  • מוצר לא מוכר, או מוכר רק בהתאמה חלקית – נפתח חלון סיווג, ורק אחרי אישור הוא נכנס.
   */
  const handleTogglePurchased = async (item) => {
    if (purchasingId) return; // פעולת רכישה אחרת עדיין רצה
    setPurchasingId(item.id);
    try {
      // פריט שכבר נרכש – השף מחזיר אותו למצב "לרכישה" (נגמר במטבח / צריך עוד)
      if (item.isPurchased) {
        await updateItem(item.id, { ...item, isPurchased: false });
        return;
      }
      const preview = await previewPurchase(item.id);
      if (preview.needsClassification) {
        setClassifying({ item, suggestion: preview.suggestion });
      } else {
        await purchaseItem(item.id);
      }
    } catch {
      // שגיאה תוצג ע"י useShoppingList
    } finally {
      setPurchasingId(null);
    }
  };

  // אישור חלון הסיווג – הכנסת המוצר למלאי עם הסיווג שהקונה בחר
  const handleConfirmClassification = async (classification) => {
    if (!classifying) return;
    setPurchasingId(classifying.item.id);
    try {
      await purchaseItem(classifying.item.id, classification);
      setClassifying(null);
    } catch {
      // שגיאה תוצג ע"י useShoppingList; החלון נשאר פתוח לתיקון
    } finally {
      setPurchasingId(null);
    }
  };

  // קונה בלבד מוחק מרשימת הקניות
  const handleDelete = async (id) => {
    try {
      await removeItem(id);
    } catch {
      // שגיאה תוצג ע"י useShoppingList
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', py: 2 }}>
      <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, bgcolor: 'background.paper', boxShadow: 3 }}>
        <Stack spacing={3}>
          {/* כותרת */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            gap={2}
          >
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary' }}>
                🛒 רשימת קניות
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
                {isChef
                  ? 'ניהול רשימת קניות – הוסף פריטים, והחזר לרשימה פריט שנרכש כשהוא נגמר או שצריך עוד.'
                  : isShopper
                  ? 'סמן פריטים שנרכשו – הם ייכנסו אוטומטית למקרר, למקפיא או לארון לפי סוג המוצר. פריט שנרכש נשאר ברשימה עד שתסיר אותו.'
                  : 'רשימת הקניות הנוכחית.'}
              </Typography>
            </Box>

            {/* שף וקונה יכולים להוסיף פריטים (כך גם בהרשאות השרת) */}
            {(isChef || isShopper) && (
              <Button
                variant="contained"
                startIcon={<Plus size={18} />}
                onClick={handleOpenDialog}
                sx={{ borderRadius: 3, textTransform: 'capitalize' }}
              >
                הוסף פריט
              </Button>
            )}
          </Stack>

          {/* סטטיסטיקה */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {[
              { label: 'סך הכל פריטים',  value: items.length,   bg: '#f8fafc' },
              { label: 'פתוחים לרכישה',   value: pendingCount,   bg: '#fff7ed' },
              { label: 'נרכשו',            value: completedCount, bg: '#f0fdf4' },
            ].map((s) => (
              <Paper key={s.label} sx={{ flex: 1, p: 3, borderRadius: 3, bgcolor: s.bg }}>
                <Typography variant="caption" color="text.secondary">{s.label}</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, mt: 1 }}>{s.value}</Typography>
              </Paper>
            ))}
          </Stack>

          <Divider />

          {/* רשימה */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <Loader size={36} className="animate-spin" />
            </Box>
          ) : items.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8, color: '#94a3b8' }}>
              <Typography variant="h6">הרשימה ריקה</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {isChef || isShopper ? 'לחץ על "הוסף פריט" כדי להתחיל' : 'אין פריטים ברשימת הקניות'}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.5}>
              {items.map((item) => (
                <Paper
                  key={item.id}
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: item.isPurchased ? '#86efac' : '#e2e8f0',
                    backgroundColor: item.isPurchased ? '#f0fdf4' : '#ffffff',
                    opacity: item.isPurchased ? 0.85 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
                    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flex: 1 }}>
                      {/* סימון נרכש – קונה בלבד */}
                      {/* קונה: פריט שנרכש מציג ✓ ירוק קבוע (רק השף מחזיר אותו לרשימה) */}
                      {isShopper && item.isPurchased && (
                        <Box sx={{ display: 'flex', p: '5px' }} title="נרכש ונכנס למלאי">
                          <CheckCircle2 size={22} color="#22c55e" />
                        </Box>
                      )}
                      {isShopper && !item.isPurchased && (
                        <IconButton
                          size="small"
                          onClick={() => handleTogglePurchased(item)}
                          disabled={purchasingId !== null}
                          title="סמן כנרכש"
                        >
                          <CheckCircle2 size={22} color="#cbd5e1" />
                        </IconButton>
                      )}
                      {/* שף – מחזיר פריט שנרכש למצב "לרכישה" */}
                      {isChef && item.isPurchased && (
                        <IconButton
                          size="small"
                          onClick={() => handleTogglePurchased(item)}
                          disabled={purchasingId !== null}
                          title="החזר לרשימה – צריך לקנות שוב"
                        >
                          <RotateCcw size={20} color="#f97316" />
                        </IconButton>
                      )}
                      <Box>
                        <Typography
                          sx={{
                            fontWeight: 700,
                            textDecoration: item.isPurchased ? 'line-through' : 'none',
                            color: item.isPurchased ? '#64748b' : '#0f172a',
                          }}
                        >
                          {item.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.quantity} {item.unit}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      {item.isPurchased && (
                        <Chip label="✅ נרכש" size="small" color="success" />
                      )}
                      {isShopper && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(item.id)}
                          title="מחק מהרשימה"
                        >
                          <Trash2 size={18} />
                        </IconButton>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </Stack>
      </Paper>

      {/* דיאלוג הוספה */}
      <Dialog
        open={openDialog}
        onClose={submitting ? undefined : () => setOpenDialog(false)}
        dir="rtl"
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: '24px', p: 1 } }}
      >
        <form onSubmit={(e) => { e.preventDefault(); handleAddItem(); }}>
          <DialogTitle sx={{ pb: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Box
                sx={{
                  width: 44, height: 44, borderRadius: '14px', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  bgcolor: '#eff6ff', color: '#2563eb',
                }}
              >
                <ShoppingCart size={22} />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.3 }}>
                  פריט חדש לרשימת הקניות
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  מה צריך לקנות, וכמה?
                </Typography>
              </Box>
            </Stack>
          </DialogTitle>

          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1.5 }}>
              <TextField
                fullWidth
                label="שם הפריט"
                placeholder="למשל: חלב, עגבניות, לחם"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                disabled={submitting}
                autoFocus
                sx={dialogFieldSx}
              />
              {/* כמות ויחידה – שני שדות זהים בגובה וברוחב, זה לצד זה */}
              <Stack direction="row" spacing={2}>
                <TextField
                  fullWidth
                  label="כמות"
                  type="number"
                  slotProps={{ htmlInput: { min: 0, step: 'any' } }}
                  value={newItemQuantity}
                  onChange={(e) => setNewItemQuantity(e.target.value)}
                  disabled={submitting}
                  sx={dialogFieldSx}
                />
                <TextField
                  select
                  fullWidth
                  label="יחידת מידה"
                  value={newItemUnit}
                  onChange={(e) => setNewItemUnit(e.target.value)}
                  disabled={submitting}
                  sx={dialogFieldSx}
                >
                  {UNITS.map((u) => (
                    <MenuItem key={u.value} value={u.value}>{u.label}</MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1, gap: 1.5 }}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => setOpenDialog(false)}
              disabled={submitting}
              sx={{ borderRadius: '14px', py: 1.1, fontWeight: 700 }}
            >
              ביטול
            </Button>
            <Button
              fullWidth
              type="submit"
              variant="contained"
              startIcon={!submitting && <Plus size={18} />}
              disabled={submitting || !newItemName.trim() || !newItemQuantity.trim()}
              sx={{ borderRadius: '14px', py: 1.1, fontWeight: 700, boxShadow: 'none', gap: 0.5 }}
            >
              {submitting ? 'מוסיף...' : 'הוסף לרשימה'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* חלון סיווג – למוצר לא מוכר או מוכר חלקית */}
      {classifying && (
        <ClassifyPurchaseDialog
          key={classifying.item.id}
          item={classifying.item}
          suggestion={classifying.suggestion}
          submitting={purchasingId !== null}
          onConfirm={handleConfirmClassification}
          onCancel={() => setClassifying(null)}
        />
      )}

      {/* שגיאה בחלון קופץ */}
      <ErrorModal
        open={!!error}
        message={error}
        onClose={clearError}
        title="שגיאה ברשימת קניות"
      />
    </Box>
  );
}
