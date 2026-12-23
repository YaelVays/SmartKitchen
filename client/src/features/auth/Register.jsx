// src/features/auth/Register.jsx
//
// הרשמה: שם משתמש, סיסמה, תפקיד – ובחירת מטבח.
// הנרשם מצטרף למטבח קיים (אם יש בו מקום לתפקיד שלו) או מקים מטבח חדש.
import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { loginSuccess } from './authSlice';
import {
  Alert, Button, TextField, Paper, Typography, Container, Box, MenuItem, CssBaseline,
  ToggleButton, ToggleButtonGroup, CircularProgress,
} from '@mui/material';
import ErrorModal from '../../components/ErrorModal';
import { fetchKitchens } from '../../services/kitchenService';

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '12px' } };

// כמה מקומות פנויים יש במטבח לתפקיד שנבחר
const freeSlots = (kitchen, role) =>
  role === 'CHEF' ? kitchen.freeChefSlots : kitchen.freeShopperSlots;

export default function Register({ onSwitchPage }) {
  const dispatch = useDispatch();
  const { register, handleSubmit, watch, control, setValue, formState: { errors } } = useForm({
    defaultValues: { username: '', password: '', role: 'SHOPPER', kitchenId: '', newKitchenName: '' },
  });

  const [kitchens, setKitchens]         = useState([]);
  const [loadingKitchens, setLoadingKitchens] = useState(true);
  const [mode, setMode]                 = useState('join'); // 'join' = מטבח קיים, 'create' = מטבח חדש
  const [submitting, setSubmitting]     = useState(false);
  const [errorMsg, setErrorMsg]         = useState(null);

  const role = watch('role');

  // טעינת רשימת המטבחים; אם עדיין אין אף מטבח – עוברים ישר להקמת מטבח חדש
  useEffect(() => {
    let cancelled = false;
    fetchKitchens()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setKitchens(list);
        if (list.length === 0) setMode('create');
      })
      .catch(() => {
        if (!cancelled) setErrorMsg('לא ניתן לטעון את רשימת המטבחים. ודא שהשרת פועל ונסה שוב.');
      })
      .finally(() => {
        if (!cancelled) setLoadingKitchens(false);
      });
    return () => { cancelled = true; };
  }, []);

  const onSubmit = async (data) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const response = await fetch('http://localhost:8080/users/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credential: { userName: data.username.trim(), password: data.password },
          role: data.role,
          // בדיוק אחד מהשניים נשלח: מטבח קיים או שם של מטבח חדש
          ...(mode === 'join'
            ? { kitchenId: Number(data.kitchenId) }
            : { newKitchenName: data.newKitchenName.trim() }),
        }),
      });

      if (!response.ok) {
        // הודעות ההרשמה מהשרת כבר בעברית (שם תפוס, מטבח מלא וכו')
        const text = await response.text();
        let message = text;
        try { message = JSON.parse(text).message || text; } catch { /* לא JSON */ }
        throw new Error(message || 'ההרשמה נכשלה');
      }

      // התחברות אוטומטית אחרי הרשמה
      const loginResponse = await fetch('http://localhost:8080/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName: data.username.trim(), password: data.password }),
      });
      if (!loginResponse.ok) {
        throw new Error('ההרשמה הצליחה, אך ההתחברות האוטומטית נכשלה. אנא התחבר ממסך הכניסה.');
      }

      const token = await loginResponse.text();
      localStorage.setItem('token', token);

      // התפקיד נלקח מהטוקן (ROLE_CHEF / ROLE_SHOPPER), בדיוק כמו בהתחברות רגילה
      const tokenPayload = JSON.parse(atob(token.split('.')[1]));
      dispatch(loginSuccess({ username: data.username.trim(), role: tokenPayload.role }));
    } catch (err) {
      const msg = err.message || '';
      setErrorMsg(
        msg.toLowerCase().includes('failed to fetch')
          ? 'לא ניתן להתחבר לשרת. ודא שהשרת פועל ונסה שוב.'
          : msg || 'ההרשמה נכשלה. אנא נסה שוב.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const roleLabel = role === 'CHEF' ? 'שפים' : 'קונים';

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f7fffb',
      direction: 'rtl',
      py: 4,
    }}>
      <CssBaseline />
      <Container maxWidth="xs">
        <Paper elevation={6} sx={{
          p: 5,
          borderRadius: 6,
          borderTop: '10px solid #36D1F0',
          backgroundColor: '#ffffff',
          textAlign: 'center',
        }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ color: '#36D1F0' }}>
            יצירת חשבון
          </Typography>
          <Typography variant="body2" sx={{ color: '#36D1F0', mb: 3 }}>
            הצטרף למטבח קיים או הקם מטבח חדש
          </Typography>

          <form onSubmit={handleSubmit(onSubmit)}>
            <TextField
              label="שם משתמש"
              fullWidth
              margin="normal"
              {...register('username', {
                required: 'חובה להזין שם',
                minLength: { value: 3, message: 'לפחות 3 תווים' },
              })}
              error={!!errors.username}
              helperText={errors.username?.message}
              sx={fieldSx}
            />
            <TextField
              label="סיסמה"
              type="password"
              fullWidth
              margin="normal"
              {...register('password', {
                required: 'חובה להזין סיסמה',
                minLength: { value: 4, message: 'לפחות 4 תווים' },
              })}
              error={!!errors.password}
              helperText={errors.password?.message}
              sx={fieldSx}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="תפקיד במטבח"
                  fullWidth
                  margin="normal"
                  onChange={(e) => {
                    field.onChange(e);
                    setValue('kitchenId', ''); // מקומות פנויים תלויים בתפקיד – בוחרים מטבח מחדש
                  }}
                  sx={{ ...fieldSx, textAlign: 'right' }}
                >
                  <MenuItem value="SHOPPER">קונה (אחראי רכש)</MenuItem>
                  <MenuItem value="CHEF">שף (ניהול מלאי)</MenuItem>
                </TextField>
              )}
            />

            {/* מטבח קיים או מטבח חדש */}
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={mode}
              onChange={(_, value) => { if (value) setMode(value); }}
              sx={{ mt: 2, mb: 1, direction: 'ltr' }}
            >
              <ToggleButton value="create" sx={{ borderRadius: '12px', fontWeight: 700 }}>
                מטבח חדש
              </ToggleButton>
              <ToggleButton value="join" disabled={kitchens.length === 0} sx={{ borderRadius: '12px', fontWeight: 700 }}>
                מטבח קיים
              </ToggleButton>
            </ToggleButtonGroup>

            {loadingKitchens ? (
              <Box sx={{ py: 2 }}><CircularProgress size={24} /></Box>
            ) : mode === 'join' ? (
              <Controller
                name="kitchenId"
                control={control}
                rules={{ required: 'יש לבחור מטבח' }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="בחר מטבח"
                    fullWidth
                    margin="normal"
                    error={!!errors.kitchenId}
                    helperText={errors.kitchenId?.message || `בכל מטבח עד 3 שפים ועד 7 קונים`}
                    sx={{ ...fieldSx, textAlign: 'right' }}
                  >
                    {kitchens.map((k) => {
                      const free = freeSlots(k, role);
                      return (
                        <MenuItem key={k.id} value={k.id} disabled={free <= 0}>
                          {k.name}
                          {' – '}
                          {free > 0 ? `${free} מקומות פנויים ל${roleLabel}` : `אין מקום ל${roleLabel}`}
                        </MenuItem>
                      );
                    })}
                  </TextField>
                )}
              />
            ) : (
              <>
                {kitchens.length === 0 && (
                  <Alert severity="info" sx={{ mt: 1, textAlign: 'right' }}>
                    עדיין אין מטבחים במערכת. הקם את המטבח הראשון.
                  </Alert>
                )}
                <TextField
                  label="שם המטבח החדש"
                  fullWidth
                  margin="normal"
                  {...register('newKitchenName', {
                    validate: (v) => (v && v.trim().length >= 2) || 'שם המטבח חייב לפחות 2 תווים',
                  })}
                  error={!!errors.newKitchenName}
                  helperText={
                    errors.newKitchenName?.message
                    || (role === 'CHEF' ? 'כשף הראשון במטבח תהיה השף הראשי שלו' : 'תהיה החבר הראשון במטבח')
                  }
                  sx={fieldSx}
                />
              </>
            )}

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={submitting || loadingKitchens}
              sx={{
                mt: 3,
                mb: 2,
                py: 1.8,
                backgroundColor: '#52D487',
                '&:hover': { backgroundColor: '#42b370' },
                fontSize: '1.1rem',
                fontWeight: 'bold',
                borderRadius: '12px',
              }}
            >
              {submitting ? <CircularProgress size={26} sx={{ color: '#fff' }} /> : 'צור חשבון והתחבר'}
            </Button>

            <Typography variant="body2" sx={{ mt: 3, color: '#475569' }}>
              כבר רשום?{' '}
              <Box
                component="span"
                onClick={onSwitchPage}
                sx={{
                  color: '#36D1F0',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  '&:hover': { textDecoration: 'underline' },
                }}
              >
                חזור להתחברות
              </Box>
            </Typography>
          </form>
        </Paper>
      </Container>

      <ErrorModal open={!!errorMsg} message={errorMsg} onClose={() => setErrorMsg(null)} title="שגיאה בהרשמה" />
    </Box>
  );
}
