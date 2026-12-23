// src/features/auth/Login.jsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { loginSuccess } from './authSlice';
import { Button, TextField, Paper, Typography, Box, CircularProgress } from '@mui/material';
import ErrorModal from '../../components/ErrorModal';
import SuccessModal from '../../components/SuccessModal';

export default function Login({ onSwitchPage }) {
  const dispatch = useDispatch();
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // תרגום שגיאות שרת לעברית מדויקת
  const translateError = (msg) => {
    if (!msg) return 'אירעה שגיאה לא ידועה. אנא נסה שוב.';
    const lower = msg.toLowerCase();
    // משתמש לא קיים וסיסמה שגויה מקבלים בכוונה אותה הודעה –
    // כדי לא לגלות למי שמנחש אילו שמות משתמש קיימים במערכת
    if (lower.includes('wrong password') || lower.includes('user not found') || lower.includes('not found')
        || lower.includes('unauthorized') || lower.includes('bad credentials') || lower.includes('invalid'))
      return 'שם משתמש או סיסמה שגויים. אנא בדוק את הפרטים ונסה שוב.';
    if (lower.includes('required') || lower.includes('validation'))
      return 'יש למלא שם משתמש וסיסמה.';
    if (lower.includes('network') || lower.includes('failed to fetch'))
      return 'לא ניתן להתחבר לשרת. ודא שהשרת פועל ונסה שוב.';
    if (lower.includes('locked') || lower.includes('disabled'))
      return 'חשבון זה נחסם. פנה למנהל המערכת.';
    return 'ההתחברות נכשלה. אנא נסה שוב.';
  };

  // השרת מחזיר שגיאה כ-JSON ({ message, status, ... }) – שולפים ממנה רק את ההודעה
  const extractServerMessage = (text) => {
    try {
      return JSON.parse(text).message || text;
    } catch {
      return text;
    }
  };

  const onSubmit = async (data) => {
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('http://localhost:8080/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName: data.username, password: data.password }),
      });

      const result = await response.text();

      if (!response.ok) {
        throw new Error(extractServerMessage(result) || `status ${response.status}`);
      }

      // שמירת הטוקן
      localStorage.setItem('token', result);

      // פענוח ה-JWT לחילוץ התפקיד
      const tokenPayload = JSON.parse(atob(result.split('.')[1]));
      const role = tokenPayload.role;

      dispatch(loginSuccess({ username: data.username, role }));

      // הצגת הצלחה בחלון קופץ (ולא alert)
      setShowSuccess(true);

    } catch (err) {
      setErrorMsg(translateError(err.message));
    } finally {
      setSubmitting(false);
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
        px: 2,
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
          backgroundColor: '#ffffff',
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 900, textAlign: 'center', mb: 1, color: '#36D1F0' }}>
          כניסה למקרר
        </Typography>
        <Typography variant="body2" sx={{ textAlign: 'center', color: '#64748b', mb: 3 }}>
          הזן את פרטי ההתחברות שלך
        </Typography>

        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextField
            fullWidth
            label="שם משתמש"
            margin="normal"
            disabled={submitting}
            {...register('username', { required: 'שם משתמש חובה' })}
            error={!!errors.username}
            helperText={errors.username?.message}
          />
          <TextField
            fullWidth
            label="סיסמה"
            type="password"
            margin="normal"
            disabled={submitting}
            {...register('password', { required: 'סיסמה חובה' })}
            error={!!errors.password}
            helperText={errors.password?.message}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={submitting}
            sx={{
              mt: 3,
              borderRadius: '1rem',
              py: 1.5,
              fontWeight: 700,
              backgroundColor: '#36D1F0',
              '&:hover': { backgroundColor: '#1bb8d8' },
              '&:disabled': { opacity: 0.7 },
            }}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : null}
          >
            {submitting ? 'מתחבר...' : 'התחבר'}
          </Button>
          <Button
            fullWidth
            variant="text"
            sx={{ mt: 1, color: '#64748b' }}
            onClick={onSwitchPage}
            disabled={submitting}
          >
            אין לך חשבון? הרשם כאן
          </Button>
        </Box>
      </Paper>

      {/* שגיאה בחלון קופץ */}
      <ErrorModal
        open={!!errorMsg}
        message={errorMsg}
        onClose={() => setErrorMsg(null)}
        title="שגיאת התחברות"
      />

      {/* הצלחה בחלון קופץ */}
      <SuccessModal
        open={showSuccess}
        message="התחברת בהצלחה! ברוך הבא."
        onClose={() => setShowSuccess(false)}
      />
    </Box>
  );
}

// import { useForm } from 'react-hook-form';
// import { useDispatch } from 'react-redux';
// import { loginSuccess } from './authSlice';
// import { Button, TextField, Paper, Typography, Box } from '@mui/material';

// export default function Login({ onSwitchPage }) {
//   const dispatch = useDispatch();
//   const { register, handleSubmit, formState: { errors } } = useForm();

//   const onSubmit = async (data) => {
//     try {
//       console.log("SENDING:", data);

//       const response = await fetch("http://localhost:8080/auth/login", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json"
//         },
//         body: JSON.stringify({
//           userName: data.username,
//           password: data.password
//         })
//       });

//       const result = await response.text();
//       console.log("SERVER RESPONSE:", result);

//       if (!response.ok) {
//         throw new Error(result);
//       }

//       // שמירת הטוקן
//       localStorage.setItem("token", result);

//       // פענוח ה-JWT לחילוץ התפקיד (role)
//       // מבנה JWT: header.payload.signature — הpayload מקודד ב-Base64
//       const tokenPayload = JSON.parse(atob(result.split('.')[1]));
//       const role = tokenPayload.role; // "ROLE_CHEF" או "ROLE_SHOPPER"

//       console.log("DECODED ROLE:", role);

//       dispatch(loginSuccess({
//         username: data.username,
//         role: role, // נשמר ב-Redux לשימוש בממשק המשתמש
//       }));

//       alert("התחברת בהצלחה");

//     } catch (err) {
//       console.error("LOGIN ERROR:", err);
//       alert(err.message);
//     }
//   };

//   return (
//     <Box
//       sx={{
//         minHeight: '100vh',
//         width: '100%',
//         display: 'flex',
//         alignItems: 'center',
//         justifyContent: 'center',
//         backgroundColor: '#f7fffb',
//         px: 2
//       }}
//       dir="rtl"
//     >
//       <Paper
//         elevation={4}
//         sx={{
//           width: '100%',
//           maxWidth: '450px',
//           p: 4,
//           borderRadius: '2rem',
//           borderTop: '10px solid #36D1F0',
//           backgroundColor: '#ffffff'
//         }}
//       >
//         <Typography variant="h4" sx={{ fontWeight: 900, textAlign: 'center', mb: 1, color: '#36D1F0' }}>
//           כניסה למקרר
//         </Typography>
//         <Typography variant="body2" sx={{ textAlign: 'center', color: '#64748b', mb: 3 }}>
//           הזן את פרטי ההתחברות שלך
//         </Typography>

//         <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
//           <TextField
//             fullWidth
//             label="שם משתמש"
//             margin="normal"
//             {...register('username', { required: 'שם משתמש חובה' })}
//             error={!!errors.username}
//             helperText={errors.username?.message}
//           />
//           <TextField
//             fullWidth
//             label="סיסמה"
//             type="password"
//             margin="normal"
//             {...register('password', { required: 'סיסמה חובה' })}
//             error={!!errors.password}
//             helperText={errors.password?.message}
//           />
//           <Button
//             type="submit"
//             fullWidth
//             variant="contained"
//             sx={{ mt: 3, borderRadius: '1rem', py: 1.5, fontWeight: 700, backgroundColor: '#36D1F0' }}
//           >
//             התחבר
//           </Button>
//           <Button
//             fullWidth
//             variant="text"
//             sx={{ mt: 1, color: '#64748b' }}
//             onClick={onSwitchPage}
//           >
//             אין לך חשבון? הרשם כאן
//           </Button>
//         </Box>
//       </Paper>
//     </Box>
//   );
// }
