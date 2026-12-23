// src/features/inventory/ProductForm.jsx
import { useForm, Controller } from 'react-hook-form';
import {
  TextField, Button, MenuItem, Select, FormControl, InputLabel,
  Stack, Typography, Box, CircularProgress, Paper, Alert,
  Checkbox, FormControlLabel,
} from '@mui/material';
import { CATEGORY_OPTIONS, STORAGE_OPTIONS } from './classificationOptions';

export default function ProductForm({ initialValues, onSubmit, onCancel, submitLabel, title, serverError, submitting }) {
  const { register, handleSubmit, watch, control, formState: { errors } } = useForm({
    defaultValues: initialValues,
  });

  const storageType = watch('storageType');

  return (
    <Box sx={{ p: 4, maxWidth: 600, margin: '0 auto' }} dir="rtl">
      <Paper elevation={3} sx={{ p: 4, borderRadius: 4 }}>
        <Typography variant="h4" sx={{ mb: 3, fontWeight: 800 }}>{title}</Typography>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Stack spacing={3}>
            {/* שגיאה שהגיעה מהשרת */}
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <TextField
              label="שם המוצר"
              fullWidth
              {...register('name', { required: 'שם המוצר הוא שדה חובה' })}
              error={!!errors.name}
              helperText={errors.name?.message}
            />

            <TextField
              label="כמות"
              type="number"
              fullWidth
              slotProps={{ htmlInput: { step: 'any', min: 0 } }}
              {...register('quantity', {
                required: 'כמות היא שדה חובה',
                valueAsNumber: true,
                validate: (v) => v > 0 || 'הכמות חייבת להיות מספר חיובי',
              })}
              error={!!errors.quantity}
              helperText={errors.quantity?.message}
            />

            <TextField
              label="יחידה"
              fullWidth
              {...register('unit', { required: 'יחידת מידה היא שדה חובה' })}
              error={!!errors.unit}
              helperText={errors.unit?.message}
            />

            {/* קטגוריה */}
            <FormControl fullWidth>
              <InputLabel id="category-label">קטגוריה</InputLabel>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Select {...field} labelId="category-label" label="קטגוריה">
                    {CATEGORY_OPTIONS.map((cat) => (
                      <MenuItem key={cat.value} value={cat.value}>{cat.label}</MenuItem>
                    ))}
                  </Select>
                )}
              />
            </FormControl>

            {/* סוג אחסון */}
            <FormControl fullWidth>
              <InputLabel id="storage-label">סוג אחסון</InputLabel>
              <Controller
                name="storageType"
                control={control}
                render={({ field }) => (
                  <Select {...field} labelId="storage-label" label="סוג אחסון">
                    {STORAGE_OPTIONS.map((st) => (
                      <MenuItem key={st.value} value={st.value}>{st.label}</MenuItem>
                    ))}
                  </Select>
                )}
              />
            </FormControl>

            {/* שדות מוצר קפוא – מופיעים רק כשנבחר מקפיא */}
            {storageType === 'FROZEN' && (
              <Stack direction="row" spacing={2}>
                <Controller
                  name="cook"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      label="מיועד לבישול"
                      control={<Checkbox checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                    />
                  )}
                />
                <Controller
                  name="bake"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      label="מיועד לאפייה"
                      control={<Checkbox checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                    />
                  )}
                />
              </Stack>
            )}

            <TextField
              label="תאריך תפוגה"
              type="date"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
              {...register('expiryDate')}
            />

            <Button type="submit" variant="contained" fullWidth size="large" disabled={submitting}>
              {submitting ? <CircularProgress size={24} /> : submitLabel}
            </Button>
            <Button variant="outlined" onClick={onCancel} fullWidth disabled={submitting}>ביטול</Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
