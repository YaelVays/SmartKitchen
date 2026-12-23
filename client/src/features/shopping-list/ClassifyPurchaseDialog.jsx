// src/features/shopping-list/ClassifyPurchaseDialog.jsx
//
// חלון הסיווג של הקונה. נפתח בסימון "נרכש" כאשר:
//  • המוצר אינו מוכר במילון הסיווג – חובה לבחור קטגוריה ומקום אחסון.
//  • המוצר זוהה רק בהתאמה חלקית – ההצעה ממולאת, והקונה מאשר או מתקן.
// הסיווג שנבחר נשמר במילון בשרת, כך שבפעם הבאה המוצר יזוהה אוטומטית.
// הרכיב מוצג רק כשיש פריט לסיווג, עם key לפי מזהה הפריט – כך הטופס מתאפס לכל פריט.
import { useState } from 'react';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, InputLabel, MenuItem, Select, Stack, TextField,
} from '@mui/material';
import { CATEGORY_OPTIONS, STORAGE_OPTIONS } from '../inventory/classificationOptions';
import { fetchSuggestedShelfLife } from '../../services/inventoryService';

export default function ClassifyPurchaseDialog({ item, suggestion, submitting, onConfirm, onCancel }) {
  const known = !!suggestion?.known;

  const [category, setCategory]       = useState(suggestion?.category || '');
  const [storageType, setStorageType] = useState(suggestion?.storageType || '');
  const [expiryDate, setExpiryDate]   = useState(suggestion?.expiryDate || '');
  // אם הקונה הקליד תאריך בעצמו (למשל מהאריזה) – לא דורסים אותו בהצעה אוטומטית
  const [dateEdited, setDateEdited]   = useState(false);

  // כשהקונה משנה קטגוריה או מקום אחסון – מבקשים מהשרת תאריך תפוגה מוצע לצירוף החדש
  const handleClassificationChange = async (nextCategory, nextStorage) => {
    setCategory(nextCategory);
    setStorageType(nextStorage);
    if (!nextCategory || !nextStorage || dateEdited) return;
    try {
      const result = await fetchSuggestedShelfLife(nextCategory, nextStorage);
      setExpiryDate(result.expiryDate || '');
    } catch {
      // אין הצעה – השרת יחשב תאריך ברירת מחדל בעצמו אם השדה יישאר ריק
    }
  };

  const canConfirm = !!category && !!storageType && !submitting;

  return (
    <Dialog open onClose={submitting ? undefined : onCancel} dir="rtl"
            PaperProps={{ sx: { borderRadius: '20px', minWidth: 360 } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>
        לאן להכניס את "{item?.name}"?
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Alert severity={known ? 'info' : 'warning'}>
            {known
              ? 'המוצר זוהה לפי מוצר דומה. בדוק שהסיווג מתאים, ותקן אם צריך.'
              : 'המוצר אינו מוכר במערכת. יש לבחור קטגוריה ומקום אחסון כדי להכניס אותו למטבח.'}
          </Alert>

          <FormControl fullWidth>
            <InputLabel id="purchase-category-label">קטגוריה</InputLabel>
            <Select
              labelId="purchase-category-label"
              label="קטגוריה"
              value={category}
              onChange={(e) => handleClassificationChange(e.target.value, storageType)}
              disabled={submitting}
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <MenuItem key={cat.value} value={cat.value}>{cat.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="purchase-storage-label">מקום אחסון</InputLabel>
            <Select
              labelId="purchase-storage-label"
              label="מקום אחסון"
              value={storageType}
              onChange={(e) => handleClassificationChange(category, e.target.value)}
              disabled={submitting}
            >
              {STORAGE_OPTIONS.map((st) => (
                <MenuItem key={st.value} value={st.value}>{st.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="תאריך תפוגה"
            type="date"
            fullWidth
            value={expiryDate}
            onChange={(e) => { setExpiryDate(e.target.value); setDateEdited(true); }}
            disabled={submitting}
            slotProps={{ inputLabel: { shrink: true } }}
            helperText="תאריך מוצע – אפשר להחליף בתאריך שמודפס על האריזה"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button onClick={onCancel} disabled={submitting} sx={{ borderRadius: '12px' }}>
          ביטול
        </Button>
        <Button
          variant="contained"
          disabled={!canConfirm}
          onClick={() => onConfirm({ category, storageType, expiryDate: expiryDate || null })}
          sx={{ borderRadius: '12px' }}
        >
          {submitting ? 'מכניס למלאי...' : 'אשר והכנס למלאי'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
