// src/components/ConfirmDialog.jsx
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, CircularProgress } from '@mui/material';
import { HelpCircle } from 'lucide-react';

const TONES = {
  primary: { color: '#0ea5e9', hover: '#0284c7' },
  success: { color: '#22c55e', hover: '#16a34a' },
  danger: { color: '#ef4444', hover: '#dc2626' },
};

/**
 * חלון אישור בסגנון ErrorModal / SuccessModal.
 * שימוש: <ConfirmDialog open title message confirmLabel tone="danger" loading onConfirm onCancel />
 */
export default function ConfirmDialog({
  open, title = 'לאשר?', message, confirmLabel = 'אישור', cancelLabel = 'ביטול',
  tone = 'primary', loading = false, onConfirm, onCancel,
}) {
  const t = TONES[tone] || TONES.primary;
  return (
    <Dialog
      open={!!open}
      onClose={loading ? undefined : onCancel}
      dir="rtl"
      PaperProps={{
        sx: { borderRadius: '20px', minWidth: 320, maxWidth: 480, p: 1, borderTop: `5px solid ${t.color}` },
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <HelpCircle color={t.color} size={24} />
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>{title}</Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ color: '#475569', fontSize: '1rem', lineHeight: 1.7 }}>{message}</Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button onClick={onCancel} disabled={loading} sx={{ borderRadius: '12px', color: '#64748b', fontWeight: 700 }}>
          {cancelLabel}
        </Button>
        <Button
          onClick={onConfirm}
          disabled={loading}
          variant="contained"
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{
            borderRadius: '12px', fontWeight: 700, backgroundColor: t.color,
            '&:hover': { backgroundColor: t.hover },
          }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
