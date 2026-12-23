// src/features/inventory/AddProduct.jsx
//
// מסך "החזרת מוצר" של השף.
// השף אינו מכניס מוצרים חדשים למטבח (זה תפקיד הקונה) – הוא רק מחזיר למקום
// כמות שלא השתמש בה, ולכן אפשר לבחור אך ורק מוצר שכבר קיים במלאי.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Autocomplete, Box, Button, CircularProgress, Paper, Stack, TextField, Typography,
} from '@mui/material';
import { fetchInventory, updateInventoryItem } from '../../services/inventoryService';

const STORAGE_LABELS = {
  REFRIGERATED: 'מקרר',
  FROZEN:       'מקפיא',
  CABINET:      'ארון / מדף',
};

export default function AddProduct() {
  const navigate = useNavigate();

  const [products, setProducts]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [selected, setSelected]       = useState(null);
  const [amount, setAmount]           = useState('');
  const [amountError, setAmountError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting]   = useState(false);

  // טעינת המוצרים הקיימים במלאי – רק מתוכם אפשר לבחור
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await fetchInventory(controller.signal);
        const list = Array.isArray(data) ? data : [];
        list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he'));
        setProducts(list);
      } catch (error) {
        if (error.name === 'AbortError') return;
        setServerError(error.message || 'לא ניתן לטעון את רשימת המוצרים.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError(null);

    if (!selected) {
      setServerError('יש לבחור מוצר מתוך המלאי.');
      return;
    }
    const returned = Number(amount);
    if (!amount || Number.isNaN(returned) || returned <= 0) {
      setAmountError('יש להזין כמות חיובית');
      return;
    }
    setAmountError(null);
    setSubmitting(true);

    try {
      const isFrozen = selected.storageType === 'FROZEN';
      const payload = {
        name:     selected.name,
        quantity: Number(selected.quantity || 0) + returned,
        unit:     selected.unit,
        category: selected.category,
        // שולחים רק את שדות הסוג הקיים, כדי שהשרת לא יחליף את מקום האחסון של המוצר
        ...(isFrozen
          ? { cook: Boolean(selected.cook), bake: Boolean(selected.bake) }
          : { requiresRefrigeration: Boolean(selected.requiresRefrigeration) }),
      };

      await updateInventoryItem(selected.id, payload);
      navigate('/inventory');
    } catch (error) {
      setServerError(error.message || 'שגיאה בהחזרת המוצר למלאי');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', minHeight: 300, alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  const unit = selected?.unit || '';

  return (
    <Box sx={{ p: 4, maxWidth: 600, margin: '0 auto' }} dir="rtl">
      <Paper elevation={3} sx={{ p: 4, borderRadius: 4 }}>
        <Typography variant="h4" sx={{ mb: 1, fontWeight: 800 }}>החזרת מוצר למלאי</Typography>
        <Typography sx={{ mb: 3, color: '#64748b' }}>
          ניתן להחזיר רק מוצר שכבר קיים במטבח. מוצרים חדשים נכנסים דרך רשימת הקניות.
        </Typography>

        <form onSubmit={handleSubmit}>
          <Stack spacing={3}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Autocomplete
              options={products}
              value={selected}
              onChange={(_, value) => setSelected(value)}
              getOptionLabel={(option) => option.name || ''}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              noOptionsText="המוצר אינו קיים במלאי"
              renderInput={(params) => <TextField {...params} label="בחר מוצר מהמלאי" />}
            />

            {selected && (
              <Alert severity="info" icon={false}>
                כמות נוכחית: <strong>{selected.quantity} {unit}</strong>
                {' · '}
                מקום אחסון: <strong>{STORAGE_LABELS[selected.storageType] || 'לא ידוע'}</strong>
              </Alert>
            )}

            <TextField
              label={unit ? `כמות להחזרה (${unit})` : 'כמות להחזרה'}
              type="number"
              fullWidth
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              slotProps={{ htmlInput: { step: 'any', min: 0 } }}
              error={!!amountError}
              helperText={amountError}
            />

            <Button type="submit" variant="contained" fullWidth size="large" disabled={submitting}>
              {submitting ? <CircularProgress size={24} /> : 'החזר למלאי'}
            </Button>
            <Button variant="outlined" onClick={() => navigate('/inventory')} fullWidth disabled={submitting}>
              ביטול
            </Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
