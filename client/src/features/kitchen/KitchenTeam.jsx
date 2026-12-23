// src/features/kitchen/KitchenTeam.jsx
//
// מסך "צוות המטבח": מי חבר במטבח, מי השף הראשי, וכמה מקומות פנויים.
//  • כל חבר רואה את הרשימה ויכול לעזוב את המטבח.
//  • רק השף הראשי יכול להסיר חברים אחרים.
import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Box, Button, Chip, CircularProgress, Divider, Paper, Stack, Typography,
} from '@mui/material';
import { ChefHat, Crown, LogOut, ShoppingCart, UserMinus } from 'lucide-react';
import { logout } from '../auth/authSlice';
import ConfirmDialog from '../../components/ConfirmDialog';
import ErrorModal from '../../components/ErrorModal';
import {
  fetchKitchenMembers, fetchMyKitchen, leaveKitchen, removeKitchenMember,
} from '../../services/kitchenService';

const ROLE_INFO = {
  CHEF:    { label: 'שף',  icon: ChefHat,      color: '#f97316', bg: '#fff7ed' },
  SHOPPER: { label: 'קונה', icon: ShoppingCart, color: '#2563eb', bg: '#eff6ff' },
};

export default function KitchenTeam() {
  const dispatch = useDispatch();

  const [kitchen, setKitchen]   = useState(null);
  const [members, setMembers]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [working, setWorking]   = useState(false);
  // פעולה שממתינה לאישור: { type: 'remove', member } או { type: 'leave' }
  const [pending, setPending]   = useState(null);

  const handleError = useCallback((err) => {
    // 401 = המשתמש כבר לא קיים (למשל הוסר מהמטבח) – מתנתקים
    if (err.status === 401) {
      dispatch(logout());
      return;
    }
    setError(err.message || 'אירעה שגיאה. נסה שוב.');
  }, [dispatch]);

  const load = useCallback(async () => {
    try {
      const [kitchenData, memberData] = await Promise.all([fetchMyKitchen(), fetchKitchenMembers()]);
      setKitchen(kitchenData);
      setMembers(Array.isArray(memberData) ? memberData : []);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    load();
  }, [load]);

  const me = members.find((m) => m.me);
  const iAmHeadChef = !!me?.headChef;

  const confirmPending = async () => {
    if (!pending) return;
    setWorking(true);
    try {
      if (pending.type === 'leave') {
        await leaveKitchen();
        dispatch(logout()); // החשבון נמחק – חוזרים למסך הכניסה
        return;
      }
      await removeKitchenMember(pending.member.id);
      setPending(null);
      await load();
    } catch (err) {
      setPending(null);
      handleError(err);
    } finally {
      setWorking(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  const stats = kitchen ? [
    { label: 'שפים',  value: `${kitchen.chefs} מתוך ${kitchen.chefs + kitchen.freeChefSlots}`,          bg: '#fff7ed' },
    { label: 'קונים', value: `${kitchen.shoppers} מתוך ${kitchen.shoppers + kitchen.freeShopperSlots}`, bg: '#eff6ff' },
    { label: 'שף ראשי', value: kitchen.headChefName || 'אין עדיין',                                      bg: '#fefce8' },
  ] : [];

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', py: 2 }} dir="rtl">
      <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, boxShadow: 3 }}>
        <Stack spacing={3}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between"
                 alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900 }}>
                👥 צוות המטבח{kitchen ? ` – ${kitchen.name}` : ''}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {iAmHeadChef
                  ? 'אתה השף הראשי: אפשר להסיר חברים מהמטבח.'
                  : 'חברי המטבח שלך. רק השף הראשי יכול להסיר חברים.'}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              color="error"
              startIcon={<LogOut size={18} />}
              onClick={() => setPending({ type: 'leave' })}
              sx={{ borderRadius: 3, fontWeight: 700, gap: 0.5 }}
            >
              עזיבת המטבח
            </Button>
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {stats.map((s) => (
              <Paper key={s.label} elevation={0} sx={{ flex: 1, p: 2.5, borderRadius: 3, bgcolor: s.bg }}>
                <Typography variant="caption" color="text.secondary">{s.label}</Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, mt: 0.5 }}>{s.value}</Typography>
              </Paper>
            ))}
          </Stack>

          <Divider />

          <Stack spacing={1.5}>
            {members.map((member) => {
              const info = ROLE_INFO[member.role] || ROLE_INFO.SHOPPER;
              const RoleIcon = info.icon;
              return (
                <Paper
                  key={member.id}
                  elevation={0}
                  sx={{
                    p: 2, borderRadius: 3, border: '1px solid',
                    borderColor: member.me ? '#93c5fd' : '#e2e8f0',
                    bgcolor: member.me ? '#f8fbff' : '#fff',
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <Box sx={{
                        width: 42, height: 42, borderRadius: '14px', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        bgcolor: info.bg, color: info.color,
                      }}>
                        <RoleIcon size={20} />
                      </Box>
                      <Box>
                        <Typography sx={{ fontWeight: 700 }}>
                          {member.userName}{member.me ? ' (אתה)' : ''}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {info.label}
                          {member.joinedAt
                            ? ` · הצטרף ב-${new Date(member.joinedAt).toLocaleDateString('he-IL')}`
                            : ''}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      {member.headChef && (
                        <Chip
                          icon={<Crown size={14} />}
                          label="שף ראשי"
                          size="small"
                          sx={{ bgcolor: '#fef9c3', fontWeight: 700, px: 0.5 }}
                        />
                      )}
                      {iAmHeadChef && !member.me && (
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          startIcon={<UserMinus size={16} />}
                          onClick={() => setPending({ type: 'remove', member })}
                          sx={{ borderRadius: '12px', gap: 0.5 }}
                        >
                          הסר מהמטבח
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        </Stack>
      </Paper>

      <ConfirmDialog
        open={!!pending}
        tone="danger"
        loading={working}
        title={pending?.type === 'leave' ? 'לעזוב את המטבח?' : 'להסיר את החבר מהמטבח?'}
        message={
          pending?.type === 'leave'
            ? `החשבון שלך יימחק ותתנתק מהמערכת. כדי לחזור תצטרך להירשם מחדש.${
                iAmHeadChef ? ' תפקיד השף הראשי יעבור לשף הוותיק ביותר שנשאר במטבח.' : ''
              }`
            : `החשבון של "${pending?.member?.userName}" יימחק והוא לא יוכל עוד להיכנס למטבח. המוצרים שהוסיף יישארו במלאי.`
        }
        confirmLabel={pending?.type === 'leave' ? 'עזוב את המטבח' : 'הסר'}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
      />

      <ErrorModal open={!!error} message={error} onClose={() => setError(null)} title="שגיאה בצוות המטבח" />
    </Box>
  );
}
