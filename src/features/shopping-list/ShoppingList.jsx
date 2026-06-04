// src/features/shopping-list/ShoppingList.jsx
import { useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControl, FormLabel, Grid, IconButton,
  MenuItem, Paper, Select, Stack, TextField, Typography,
} from '@mui/material';
import { CheckCircle2, Plus, Trash2, AlertCircle, Loader, XCircle } from 'lucide-react';
import { useShoppingList } from '../../hooks/useShoppingList';
import ErrorModal from '../../components/ErrorModal';

const UNITS = [
  { value: 'g',       label: 'גרם (g)'      },
  { value: 'kg',      label: 'קילוגרם (kg)' },
  { value: 'ml',      label: 'מיליליטר (ml)'},
  { value: 'l',       label: 'ליטר (l)'     },
  { value: 'unit',    label: 'יחידה'         },
  { value: 'box',     label: 'קופסה'         },
  { value: 'package', label: 'חבילה'         },
];

export default function ShoppingList() {
  const { items, loading, error, addItem, updateItem, removeItem, reload, clearError } = useShoppingList();
  const { user } = useSelector((state) => state.auth);

  const isChef    = user?.role === 'ROLE_CHEF';
  const isShopper = user?.role === 'ROLE_SHOPPER';

  const [newItemName,     setNewItemName]     = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('');
  const [newItemUnit,     setNewItemUnit]     = useState('unit');
  const [openDialog,  setOpenDialog]  = useState(false);
  const [submitting,  setSubmitting]  = useState(false);

  const completedCount = useMemo(() => items.filter((i) => i.isPurchased).length, [items]);
  const pendingCount   = items.length - completedCount;

  const handleOpenDialog = () => {
    setNewItemName('');
    setNewItemQuantity('');
    setNewItemUnit('unit');
    setOpenDialog(true);
  };

  const handleAddItem = async () => {
    const trimmedName     = newItemName.trim();
    const trimmedQuantity = newItemQuantity.trim();
    if (!trimmedName || !trimmedQuantity) return;

    setSubmitting(true);
    try {
      await addItem({
        name:        trimmedName,
        quantity:    parseFloat(trimmedQuantity),
        unit:        newItemUnit,
        isPurchased: false,
      });
      setOpenDialog(false);
    } finally {
      setSubmitting(false);
    }
  };

  // קונה מסמן כנרכש – אוטומטית עובר למקרר (בשרת)
  const handleTogglePurchased = async (item) => {
    try {
      await updateItem(item.id, { ...item, isPurchased: !item.isPurchased });
    } catch {
      // שגיאה תוצג ע"י useShoppingList
    }
  };

  // קונה בלבד מוחק מרשימת הקניות
  const handleDelete = async (id) => {
    try {
      await removeItem(id);
    } catch {
      // שגיאה תוצג ע"י useShoppingList
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', py: 2 }}>
      <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, bgcolor: 'background.paper', boxShadow: 3 }}>
        <Stack spacing={3}>
          {/* כותרת */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            gap={2}
          >
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary' }}>
                🛒 רשימת קניות
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
                {isChef
                  ? 'ניהול רשימת קניות – הוסף פריטים והסר סימוני רכישה.'
                  : isShopper
                  ? 'סמן פריטים שנרכשו – הם יתווספו אוטומטית למקרר! ניתן גם להוסיף פריטים חדשים.'
                  : 'רשימת הקניות הנוכחית.'}
              </Typography>
            </Box>

            {/* שף וקונה יכולים להוסיף פריטים */}
            {(isChef || isShopper) && (
              <Button
                variant="contained"
                startIcon={<Plus size={18} />}
                onClick={handleOpenDialog}
                sx={{ borderRadius: 3, textTransform: 'capitalize' }}
              >
                הוסף פריט
              </Button>
            )}
          </Stack>

          {/* סטטיסטיקה */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {[
              { label: 'סך הכל פריטים',  value: items.length,   bg: '#f8fafc' },
              { label: 'פתוחים לרכישה',   value: pendingCount,   bg: '#fff7ed' },
              { label: 'נרכשו',            value: completedCount, bg: '#f0fdf4' },
            ].map((s) => (
              <Paper key={s.label} sx={{ flex: 1, p: 3, borderRadius: 3, bgcolor: s.bg }}>
                <Typography variant="caption" color="text.secondary">{s.label}</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, mt: 1 }}>{s.value}</Typography>
              </Paper>
            ))}
          </Stack>

          <Divider />

          {/* רשימה */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <Loader size={36} className="animate-spin" />
            </Box>
          ) : items.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8, color: '#94a3b8' }}>
              <Typography variant="h6">הרשימה ריקה</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {isChef || isShopper ? 'לחץ על "הוסף פריט" כדי להתחיל' : 'אין פריטים ברשימת הקניות'}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.5}>
              {items.map((item) => (
                <Paper
                  key={item.id}
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: item.isPurchased ? '#86efac' : '#e2e8f0',
                    backgroundColor: item.isPurchased ? '#f0fdf4' : '#ffffff',
                    opacity: item.isPurchased ? 0.85 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
                    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flex: 1 }}>
                      {/* סימון נרכש – קונה בלבד */}
                      {isShopper && (
                        <IconButton
                          size="small"
                          onClick={() => handleTogglePurchased(item)}
                          title={item.isPurchased ? 'בטל סימון' : 'סמן כנרכש'}
                        >
                          {item.isPurchased
                            ? <CheckCircle2 size={22} color="#22c55e" />
                            : <CheckCircle2 size={22} color="#cbd5e1" />}
                        </IconButton>
                      )}
                      {/* שף – רק ביטול סימון */}
                      {isChef && item.isPurchased && (
                        <IconButton size="small" onClick={() => handleTogglePurchased(item)} title="בטל סימון">
                          <XCircle size={22} color="#f97316" />
                        </IconButton>
                      )}
                      <Box>
                        <Typography
                          sx={{
                            fontWeight: 700,
                            textDecoration: item.isPurchased ? 'line-through' : 'none',
                            color: item.isPurchased ? '#64748b' : '#0f172a',
                          }}
                        >
                          {item.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.quantity} {item.unit}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      {item.isPurchased && (
                        <Chip label="✅ נרכש" size="small" color="success" />
                      )}
                      {isShopper && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(item.id)}
                          title="מחק מהרשימה"
                        >
                          <Trash2 size={18} />
                        </IconButton>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </Stack>
      </Paper>

      {/* דיאלוג הוספה */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} dir="rtl" PaperProps={{ sx: { borderRadius: '20px', minWidth: 340 } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>הוסף פריט לרשימת הקניות</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="שם הפריט"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              disabled={submitting}
              autoFocus
            />
            <Stack direction="row" spacing={1.5}>
              <TextField
                label="כמות"
                type="number"
                inputProps={{ min: 0, step: 'any' }}
                value={newItemQuantity}
                onChange={(e) => setNewItemQuantity(e.target.value)}
                disabled={submitting}
                sx={{ flex: 1 }}
              />
              <FormControl sx={{ minWidth: 130 }}>
                <FormLabel sx={{ fontSize: '0.8rem', mb: 0.5 }}>יחידה</FormLabel>
                <Select
                  size="small"
                  value={newItemUnit}
                  onChange={(e) => setNewItemUnit(e.target.value)}
                  disabled={submitting}
                >
                  {UNITS.map((u) => (
                    <MenuItem key={u.value} value={u.value}>{u.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button onClick={() => setOpenDialog(false)} disabled={submitting} sx={{ borderRadius: '12px' }}>
            ביטול
          </Button>
          <Button
            variant="contained"
            onClick={handleAddItem}
            disabled={submitting || !newItemName.trim() || !newItemQuantity.trim()}
            sx={{ borderRadius: '12px' }}
          >
            {submitting ? 'מוסיף...' : 'הוסף'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* שגיאה בחלון קופץ */}
      <ErrorModal
        open={!!error}
        message={error}
        onClose={clearError}
        title="שגיאה ברשימת קניות"
      />
    </Box>
  );
}

// import { useState, useMemo } from "react";
// import { useSelector } from "react-redux";
// import {
//   Box,
//   Button,
//   Chip,
//   Dialog,
//   DialogActions,
//   DialogContent,
//   DialogTitle,
//   Divider,
//   FormControl,
//   FormLabel,
//   Grid,
//   IconButton,
//   MenuItem,
//   Paper,
//   Select,
//   Stack,
//   TextField,
//   Typography,
// } from "@mui/material";
// import { CheckCircle2, Plus, Trash2, AlertCircle, Loader, XCircle } from "lucide-react";
// import { useShoppingList } from "../../hooks/useShoppingList";

// const UNITS = [
//   { value: "g", label: "גרם (g)" },
//   { value: "kg", label: "קילוגרם (kg)" },
//   { value: "ml", label: "מיליליטר (ml)" },
//   { value: "l", label: "ליטר (l)" },
//   { value: "unit", label: "יחידה" },
//   { value: "box", label: "קופסה" },
//   { value: "package", label: "חבילה" },
// ];

// export default function ShoppingList() {
//   const { items, loading, error, addItem, updateItem, removeItem, reload } = useShoppingList();
//   const { user } = useSelector((state) => state.auth);

//   // תפקיד המשתמש המחובר
//   const isChef = user?.role === "ROLE_CHEF";
//   const isShopper = user?.role === "ROLE_SHOPPER";

//   const [newItemName, setNewItemName] = useState("");
//   const [newItemQuantity, setNewItemQuantity] = useState("");
//   const [newItemUnit, setNewItemUnit] = useState("unit");
//   const [openDialog, setOpenDialog] = useState(false);
//   const [submitting, setSubmitting] = useState(false);

//   const completedCount = useMemo(() => items.filter((item) => item.isPurchased).length, [items]);
//   const pendingCount = items.length - completedCount;

//   const handleOpenDialog = () => {
//     setNewItemName("");
//     setNewItemQuantity("");
//     setNewItemUnit("unit");
//     setOpenDialog(true);
//   };

//   const handleAddItem = async () => {
//     const trimmedName = newItemName.trim();
//     const trimmedQuantity = newItemQuantity.trim();
//     if (!trimmedName || !trimmedQuantity) return;

//     setSubmitting(true);
//     try {
//       await addItem({
//         name: trimmedName,
//         quantity: parseFloat(trimmedQuantity),
//         unit: newItemUnit,
//         isPurchased: false,
//       });
//       setOpenDialog(false);
//     } catch (err) {
//       console.error("Error adding item:", err);
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   // קונה מסמן כנרכש / שף מסיר סימון נרכש
//   const handleTogglePurchased = async (item) => {
//     try {
//       await updateItem(item.id, {
//         ...item,
//         isPurchased: !item.isPurchased,
//       });
//     } catch (err) {
//       console.error("Error updating item:", err);
//     }
//   };

//   // רק קונה מוחק מהרשימה
//   const handleDelete = async (id) => {
//     if (window.confirm("האם אתה בטוח שברצונך למחוק פריט זה?")) {
//       try {
//         await removeItem(id);
//       } catch (err) {
//         console.error("Error deleting item:", err);
//       }
//     }
//   };

//   return (
//     <Box sx={{ maxWidth: 1200, mx: "auto", py: 2 }}>
//       <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, bgcolor: "background.paper", boxShadow: 3 }}>
//         <Stack spacing={3}>
//           {/* Header */}
//           <Stack
//             direction={{ xs: "column", sm: "row" }}
//             justifyContent="space-between"
//             alignItems={{ xs: "flex-start", sm: "center" }}
//             gap={2}
//           >
//             <Box>
//               <Typography variant="h4" sx={{ fontWeight: 900, color: "text.primary" }}>
//                 🛒 רשימת קניות
//               </Typography>
//               <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
//                 {isChef
//                   ? "ניהול רשימת קניות – הוסף פריטים והסר סימוני רכישה."
//                   : "סמן פריטים שנרכשו – הם יתווספו אוטומטית למקרר!"}
//               </Typography>
//             </Box>

//             {/* הוספת פריט – שף בלבד */}
//             {isChef && (
//               <Button
//                 variant="contained"
//                 startIcon={<Plus size={18} />}
//                 onClick={handleOpenDialog}
//                 sx={{ borderRadius: 3, textTransform: "capitalize" }}
//               >
//                 הוסף פריט
//               </Button>
//             )}
//           </Stack>

//           {/* Stats */}
//           <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
//             <Paper sx={{ flex: 1, p: 3, borderRadius: 3, bgcolor: "#f8fafc" }}>
//               <Typography variant="caption" color="text.secondary">סך הכל פריטים</Typography>
//               <Typography variant="h5" sx={{ fontWeight: 800, mt: 1 }}>{items.length}</Typography>
//             </Paper>
//             <Paper sx={{ flex: 1, p: 3, borderRadius: 3, bgcolor: "#f8fafc" }}>
//               <Typography variant="caption" color="text.secondary">פתוחים לרכישה</Typography>
//               <Typography variant="h5" sx={{ fontWeight: 800, mt: 1 }}>{pendingCount}</Typography>
//             </Paper>
//             <Paper sx={{ flex: 1, p: 3, borderRadius: 3, bgcolor: "#f8fafc" }}>
//               <Typography variant="caption" color="text.secondary">כבר נרכשו</Typography>
//               <Typography variant="h5" sx={{ fontWeight: 800, mt: 1 }}>{completedCount}</Typography>
//             </Paper>
//           </Stack>

//           <Divider sx={{ my: 1 }} />

//           {/* Error */}
//           {error && (
//             <Paper sx={{ p: 2, borderRadius: 3, bgcolor: "#fee2e2", border: "1px solid #fca5a5" }}>
//               <Stack direction="row" spacing={1} alignItems="center">
//                 <AlertCircle size={18} color="#dc2626" />
//                 <Typography sx={{ color: "#dc2626", fontWeight: 600 }}>{error}</Typography>
//               </Stack>
//             </Paper>
//           )}

//           {/* Loading */}
//           {loading ? (
//             <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
//               <Stack alignItems="center" spacing={2}>
//                 <Loader size={32} style={{ animation: "spin 1s linear infinite" }} />
//                 <Typography color="text.secondary">טוען רשימת קניות...</Typography>
//               </Stack>
//             </Box>
//           ) : items.length === 0 ? (
//             <Paper
//               sx={{
//                 p: 6, textAlign: "center", borderRadius: 4,
//                 border: "1px dashed", borderColor: "divider", bgcolor: "#fafbff",
//               }}
//             >
//               <Typography variant="h6" sx={{ fontWeight: 700, color: "text.secondary" }}>
//                 אין פריטים ברשימת הקניות
//               </Typography>
//               {isChef && (
//                 <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
//                   לחץ על "הוסף פריט" כדי להתחיל.
//                 </Typography>
//               )}
//             </Paper>
//           ) : (
//             <Stack spacing={2}>
//               {items.map((item) => (
//                 <Paper
//                   key={item.id}
//                   sx={{
//                     p: 3,
//                     display: "grid",
//                     gridTemplateColumns: { xs: "1fr", md: "auto 1fr auto" },
//                     gap: 2,
//                     alignItems: "center",
//                     borderRadius: 4,
//                     opacity: item.isPurchased ? 0.65 : 1,
//                     bgcolor: item.isPurchased ? "#f3f4f6" : "background.paper",
//                     border: "1px solid #e5e7eb",
//                   }}
//                 >
//                   {/* שם ומצב */}
//                   <Stack direction="row" alignItems="center" spacing={2}>
//                     {/*
//                       כפתור סימון / הסרת סימון:
//                         • קונה רואה כפתור "סמן כנרכש" רק על פריטים שעוד לא נרכשו
//                         • שף רואה כפתור "הסר סימון" רק על פריטים שנרכשו
//                     */}
//                     {isShopper && !item.isPurchased && (
//                       <Button
//                         variant="outlined"
//                         color="inherit"
//                         size="small"
//                         onClick={() => handleTogglePurchased(item)}
//                         sx={{
//                           borderRadius: "50%", minWidth: 44, height: 44,
//                           display: "flex", alignItems: "center", justifyContent: "center",
//                         }}
//                         title="סמן כנרכש"
//                       >
//                         ○
//                       </Button>
//                     )}
//                     {isChef && item.isPurchased && (
//                       <Button
//                         variant="outlined"
//                         color="warning"
//                         size="small"
//                         onClick={() => handleTogglePurchased(item)}
//                         sx={{
//                           borderRadius: "50%", minWidth: 44, height: 44,
//                           display: "flex", alignItems: "center", justifyContent: "center",
//                         }}
//                         title="הסר סימון נרכש"
//                       >
//                         <XCircle size={20} />
//                       </Button>
//                     )}
//                     {/* spacer כשאין כפתור toggle */}
//                     {((isShopper && item.isPurchased) || (isChef && !item.isPurchased)) && (
//                       <Box sx={{ width: 44, height: 44 }} />
//                     )}

//                     <Box>
//                       <Typography
//                         variant="body1"
//                         sx={{
//                           fontWeight: 700,
//                           textDecoration: item.isPurchased ? "line-through" : "none",
//                           color: item.isPurchased ? "text.disabled" : "text.primary",
//                         }}
//                       >
//                         {item.name}
//                       </Typography>
//                       <Chip
//                         label={`${item.quantity} ${UNITS.find((u) => u.value === item.unit)?.label || item.unit}`}
//                         size="small"
//                         variant="outlined"
//                         sx={{ mt: 1, borderRadius: 2 }}
//                       />
//                     </Box>
//                   </Stack>

//                   {/* Badge מצב */}
//                   <Box>
//                     {item.isPurchased ? (
//                       <Chip label="✓ נרכש – נוסף למקרר" color="success" variant="filled" sx={{ borderRadius: 2 }} />
//                     ) : (
//                       <Chip label="⏳ בהמתנה" variant="outlined" sx={{ borderRadius: 2 }} />
//                     )}
//                   </Box>

//                   {/* מחיקה – קונה בלבד */}
//                   {isShopper && (
//                     <IconButton color="error" onClick={() => handleDelete(item.id)} sx={{ borderRadius: 2 }}>
//                       <Trash2 size={20} />
//                     </IconButton>
//                   )}
//                   {/* placeholder ליישור כשאין כפתור מחיקה */}
//                   {isChef && <Box sx={{ width: 40 }} />}
//                 </Paper>
//               ))}
//             </Stack>
//           )}

//           {/* רענון */}
//           <Stack direction="row" justifyContent="center">
//             <Button variant="outlined" onClick={reload} sx={{ borderRadius: 3, textTransform: "capitalize" }}>
//               רענן רשימה
//             </Button>
//           </Stack>
//         </Stack>
//       </Paper>

//       {/* דיאלוג הוספת פריט – שף בלבד */}
//       {isChef && (
//         <Dialog open={openDialog} onClose={() => !submitting && setOpenDialog(false)} maxWidth="sm" fullWidth>
//           <DialogTitle sx={{ fontWeight: 900, fontSize: "1.5rem" }}>הוסף פריט לרשימה</DialogTitle>
//           <DialogContent sx={{ pt: 2 }}>
//             <Stack spacing={2}>
//               <TextField
//                 autoFocus
//                 fullWidth
//                 label="שם המוצר"
//                 value={newItemName}
//                 onChange={(e) => setNewItemName(e.target.value)}
//                 placeholder="לדוגמה: לחם מלא"
//               />
//               <Grid container spacing={2}>
//                 <Grid item xs={6}>
//                   <TextField
//                     fullWidth
//                     label="כמות"
//                     type="number"
//                     value={newItemQuantity}
//                     onChange={(e) => setNewItemQuantity(e.target.value)}
//                     inputProps={{ min: 0, step: "0.1" }}
//                   />
//                 </Grid>
//                 <Grid item xs={6}>
//                   <FormControl fullWidth>
//                     <FormLabel>יחידת מידה</FormLabel>
//                     <Select value={newItemUnit} onChange={(e) => setNewItemUnit(e.target.value)}>
//                       {UNITS.map((unit) => (
//                         <MenuItem key={unit.value} value={unit.value}>{unit.label}</MenuItem>
//                       ))}
//                     </Select>
//                   </FormControl>
//                 </Grid>
//               </Grid>
//             </Stack>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={() => setOpenDialog(false)} disabled={submitting}>בטל</Button>
//             <Button
//               onClick={handleAddItem}
//               variant="contained"
//               disabled={!newItemName.trim() || !newItemQuantity.trim() || submitting}
//             >
//               {submitting ? "מוסיף..." : "הוסף"}
//             </Button>
//           </DialogActions>
//         </Dialog>
//       )}

//       <style>{`
//         @keyframes spin {
//           from { transform: rotate(0deg); }
//           to   { transform: rotate(360deg); }
//         }
//       `}</style>
//     </Box>
//   );
// }
