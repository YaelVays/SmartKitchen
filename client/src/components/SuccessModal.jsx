// src/components/SuccessModal.jsx
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box } from '@mui/material';
import { CheckCircle2 } from 'lucide-react';

/**
 * חלון קופץ להצגת הצלחה בעברית במקום alert()
 * שימוש: <SuccessModal open={showSuccess} message="..." onClose={() => setShowSuccess(false)} />
 */
export default function SuccessModal({ open, message, onClose, title = 'הצלחה' }) {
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
          borderTop: '5px solid #22c55e',
        },
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <CheckCircle2 color="#22c55e" size={24} />
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
            {title}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ color: '#475569', fontSize: '1rem', lineHeight: 1.7 }}>
          {message}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            borderRadius: '12px',
            backgroundColor: '#22c55e',
            '&:hover': { backgroundColor: '#16a34a' },
            fontWeight: 700,
          }}
        >
          סגור
        </Button>
      </DialogActions>
    </Dialog>
  );
}
