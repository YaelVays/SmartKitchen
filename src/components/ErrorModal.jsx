// src/components/ErrorModal.jsx
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box } from '@mui/material';
import { AlertCircle } from 'lucide-react';

/**
 * חלון קופץ להצגת שגיאות בעברית במקום alert()
 * שימוש: <ErrorModal open={!!error} message={error} onClose={() => setError(null)} />
 */
export default function ErrorModal({ open, message, onClose, title = 'שגיאה' }) {
  return (
    <Dialog
      open={!!open}
      onClose={onClose}
      dir="rtl"
      PaperProps={{
        sx: {
          borderRadius: '20px',
          minWidth: 320,
          maxWidth: 480,
          p: 1,
          borderTop: '5px solid #ef4444',
        },
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <AlertCircle color="#ef4444" size={24} />
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
            {title}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ color: '#475569', fontSize: '1rem', lineHeight: 1.7 }}>
          {message || 'אירעה שגיאה לא ידועה. אנא נסה שוב.'}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            borderRadius: '12px',
            backgroundColor: '#ef4444',
            '&:hover': { backgroundColor: '#dc2626' },
            fontWeight: 700,
          }}
        >
          סגור
        </Button>
      </DialogActions>
    </Dialog>
  );
}
