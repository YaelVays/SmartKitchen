import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { loginSuccess } from './authSlice';
import {
  Button, TextField, Paper, Typography,
  Container, Box, MenuItem, CssBaseline
} from '@mui/material';

export default function Register({ onSwitchPage }) {
  const dispatch = useDispatch();
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { role: 'SHOPPER' }
  });

  const onSubmit = async (data) => {
    try {
      const response = await fetch("http://localhost:8080/users/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          credential: {
            userName: data.username,
            password: data.password
          },
          role: data.role
        })
      });
      if (!response.ok) {
        throw new Error("Register failed");
      }
      const user = await response.json();
      console.log("REGISTER SUCCESS:", user);
      // התחברות אוטומטית אחרי הרשמה
      const loginResponse = await fetch("http://localhost:8080/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userName: data.username,
          password: data.password
        })
      });
  
      const token = await loginResponse.text();
  
      localStorage.setItem("token", token);
  
      dispatch(loginSuccess({
        username: data.username,
        role: data.role
      }));
  
      alert("נרשמת בהצלחה!");
  
    } catch (err) {
  
      console.error(err);
  
      alert("שגיאה בהרשמה");
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f7fffb', // שיניתי לרקע בהיר ממש (Off-white)
      direction: 'rtl'
    }}>
      <CssBaseline />
      <Container maxWidth="xs">
        <Paper elevation={6} sx={{
          p: 5,
          borderRadius: 6,
          borderTop: '10px solid #36D1F0', // הטורקיז שלך
          backgroundColor: '#ffffff', // כרטיס לבן נקי
          textAlign: 'center'
        }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ color: '#36D1F0' }}>
            יצירת חשבון
          </Typography>
          <Typography variant="body2" sx={{ color: '#36D1F0', mb: 4 }}>
            הצטרף למערכת ניהול המקרר החכם
          </Typography>

          <form onSubmit={handleSubmit(onSubmit)}>
            <TextField
              label="שם משתמש"
              fullWidth
              margin="normal"
              {...register("username", {
                required: "חובה להזין שם",
                minLength: { value: 3, message: "לפחות 3 תווים" }
              })}
              error={!!errors.username}
              helperText={errors.username?.message}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
            />
            <TextField
              label="סיסמה"
              type="password"
              fullWidth
              margin="normal"
              {...register("password", {
                required: "חובה להזין סיסמה",
                minLength: {
                  value: 4,
                  message: "לפחות 4 תווים"
                }
              })}
              error={!!errors.password}
              helperText={errors.password?.message}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px'
                }
              }}
            />

            <TextField
              select
              label="תפקיד במערכת"
              fullWidth
              margin="normal"
              defaultValue="SHOPPER"
              {...register("role")}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' }, textAlign: 'right' }}
            >
              <MenuItem value="SHOPPER">קונה (אחראי רכש)</MenuItem>
              <MenuItem value="CHEF">שף (ניהול מלאי)</MenuItem>
            </TextField>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{
                mt: 4,
                mb: 2,
                py: 1.8,
                backgroundColor: '#52D487', // הירוק שלך
                '&:hover': { backgroundColor: '#42b370' },
                fontSize: '1.1rem',
                fontWeight: 'bold',
                borderRadius: '12px'
              }}
            >
              צור חשבון והתחבר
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
                  textDecoration: 'none',
                  '&:hover': { textDecoration: 'underline' }
                }}
              >
                חזור להתחברות
              </Box>
            </Typography>
          </form>
        </Paper>
      </Container>
    </Box>
  );
}