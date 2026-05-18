import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { loginSuccess } from './authSlice';
import { Button, TextField, Paper, Typography, Box } from '@mui/material';

export default function Login({ onSwitchPage }) {
  const dispatch = useDispatch();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {

    try {
  
      console.log("SENDING:", data);
  
      const response = await fetch("http://localhost:8080/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userName: data.username,
          password: data.password
        })
      });
  
      // נקרא את התשובה מהשרת
      const result = await response.text();
  
      console.log("SERVER RESPONSE:", result);
  
      if (!response.ok) {
        throw new Error(result);
      }
  
      // שמירת הטוקן
      localStorage.setItem("token", result);
  
      dispatch(loginSuccess({
        username: data.username
      }));
  
      alert("התחברת בהצלחה");
  
    } catch (err) {
  
      console.error("LOGIN ERROR:", err);
  
      alert(err.message);
    }
  };

  return (
    <Box 
      sx={{ 
        minHeight: '100vh', 
        width: '100%', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        backgroundColor: '#f7fffb',
        px: 2 
      }} 
      dir="rtl"
    > 
      <Paper 
        elevation={4} 
        sx={{ 
          width: '100%', 
          maxWidth: '450px', 
          p: 4, 
          borderRadius: '2rem', 
          borderTop: '10px solid #36D1F0',
          backgroundColor: '#ffffff' 
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 900, textAlign: 'center', mb: 1, color: '#36D1F0' }}>
          כניסה למקרר
        </Typography>
        
        <Typography variant="body2" sx={{ textAlign: 'center', mb: 4, color: '#36D1F0', fontWeight: 500 }}>
          ברוך הבא! אנא הזדהה כדי להמשיך
        </Typography>

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <TextField
            label="שם משתמש"
            variant="filled"
            fullWidth
            {...register("username", { 
                required: "חובה להזין שם משתמש",
                minLength: { value: 1, message: "מינימום 3 תווים" } 
            })}
            error={!!errors.username}
            helperText={errors.username?.message}
            InputProps={{ disableUnderline: true, style: { borderRadius: '12px' } }}
          />
          <TextField
            label="סיסמה"
            type="password"
            variant="filled"
            fullWidth
            {...register("password", {
            required: "חובה להזין סיסמה"
            })}
            error={!!errors.password}
            helperText={errors.password?.message}
            InputProps={{
            disableUnderline: true,
            style: { borderRadius: '12px' }}}
        />

          <Button 
            type="submit"
            variant="contained" 
            fullWidth
            sx={{ 
              backgroundColor: '#52D487', 
              '&:hover': { backgroundColor: '#42b370' },
              borderRadius: '12px',
              paddingY: '14px',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              boxShadow: '0 4px 14px 0 rgba(82, 212, 135, 0.39)',
              textTransform: 'none'
            }}
          >
            התחברות למערכת
          </Button>

          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: '#475569' }}>
              עוד לא נרשמת? {' '}
              <span 
                style={{ 
                  color: '#36D1F0', 
                  fontWeight: 'bold', 
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
                onClick={onSwitchPage}
              >
                צור חשבון חדש
              </span>
            </Typography>
          </Box>
        </form>
      </Paper>
    </Box>
  );
}