// src/features/inventory/InventoryDashboard.jsx
import React, { useMemo, useState } from 'react';
import {
  Box,
  Chip,
  Stack,
  Typography,
  Paper,
  CircularProgress,
  Grid,
  Button,
  TextField,
  InputAdornment,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search, RefreshCcw, Plus, Edit3, Trash2 } from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import ErrorModal from '../../components/ErrorModal.jsx';

export const CATEGORY_DETAILS = {
  ALL:        { label: 'הכל',        color: '#64748b', icon: '📋' },
  DAIRY:      { label: 'מוצרי חלב', color: '#36D1F0', icon: '🥛' },
  VEGETABLES: { label: 'ירקות',      color: '#52D487', icon: '🥦' },
  FRUITS:     { label: 'פירות',      color: '#FFB347', icon: '🍎' },
  MEAT:       { label: 'בשר',        color: '#FF6B6B', icon: '🥩' },
  BAKERY:     { label: 'מאפים',      color: '#D4A373', icon: '🥖' },
  DRINKS:     { label: 'משקאות',     color: '#4A90E2', icon: '🥤' },
  OTHER:      { label: 'כללי',       color: '#94A3B8', icon: '📦' },
};

/**
 * קביעה אמינה של סוג האחסון:
 * - FROZEN / freezer / isFrozen=true → הקפאה
 * - CABINET / pantry / ארון        → ארון
 * - כל השאר                         → קירור
 */
function detectStorageType(product) {
  // בדיקה ראשית לפי שדה storageType שמגיע מהשרת (הכי מדויק)
  const st = (product.storageType || product.storage || product.location || '').toString().toUpperCase();
  if (st === 'FROZEN' || st.includes('FREEZ') || st.includes('הקפאה')) return 'frozen';
  if (st === 'CABINET' || st === 'PANTRY' || st.includes('ארון') || st.includes('CABINET')) return 'cabinet';

  // fallback – שדה isFrozen מפורש
  if (product.isFrozen === true) return 'frozen';
  if (product.isCabinet === true) return 'cabinet';

  return 'refrigerated';
}

// 0=קירור, 1=הקפאה, 2=ארון
const STORAGE_TABS = [
  { label: '❄️ מוצרי קירור',   value: 'refrigerated' },
  { label: '🧊 מוצרי הקפאה',   value: 'frozen'       },
  { label: '🗄️ ארון / מדף',     value: 'cabinet'      },
];

export default function InventoryDashboard() {
  const [storageFilter, setStorageFilter] = useState('refrigerated');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const { products, loading, error, reload, removeItem, clearError } = useInventory();
  const navigate = useNavigate();

  const { user } = useSelector((state) => state.auth);
  const isChef    = user?.role === 'ROLE_CHEF';
  const isShopper = user?.role === 'ROLE_SHOPPER';

  const summary = useMemo(() => {
    const total        = products.length;
    const frozen       = products.filter((p) => detectStorageType(p) === 'frozen').length;
    const cabinet      = products.filter((p) => detectStorageType(p) === 'cabinet').length;
    const refrigerated = products.filter((p) => detectStorageType(p) === 'refrigerated').length;
    const expired = products.filter((p) => {
      if (!p.expiryDate) return false;
      return new Date(p.expiryDate) < new Date();
    }).length;
    return { total, frozen, refrigerated, cabinet, expired };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      const name     = (product.name || product.title || product.productName || '').toLowerCase();
      const category = (product.category || product.type || '').toUpperCase();
      const sType    = detectStorageType(product);

      if (selectedCategory !== 'ALL' && category !== selectedCategory) return false;
      if (sType !== storageFilter) return false;
      if (search && !name.includes(search)) return false;
      return true;
    });
  }, [products, searchTerm, selectedCategory, storageFilter]);

  const storageIcon = { frozen: '🧊', refrigerated: '❄️', cabinet: '🗄️' };
  const storageLabel = { frozen: 'הקפאה', refrigerated: 'קירור', cabinet: 'ארון' };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '1200px', margin: '0 auto' }}>
      {/* כותרת */}
      <Stack direction="row" alignItems="flex-end" justifyContent="space-between" flexWrap="wrap" sx={{ mb: 3, gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b', textAlign: 'right' }}>
            ניהול מלאי מקרר
          </Typography>
          <Typography sx={{ color: '#64748b', mt: 1, textAlign: 'right' }}>
            {isChef
              ? 'פיקוח על מלאי קירור, הקפאה וארון – עריכה, מחיקה וסינון.'
              : 'צפייה במלאי הקירור, ההקפאה והארון – חיפוש וסינון.'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={2} flexWrap="wrap">
          {/* שף וקונה יכולים להוסיף מוצר למקרר */}
          {(isChef || isShopper) && (
            <Button
              variant="outlined"
              startIcon={<Plus />}
              onClick={() => navigate('/inventory/add')}
              disabled={loading}
              sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
            >
              הוסף מוצר
            </Button>
          )}
          <Button
            variant="contained"
            startIcon={<RefreshCcw />}
            onClick={reload}
            disabled={loading}
            sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
          >
            רענן מלאי
          </Button>
        </Stack>
      </Stack>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'סה"כ מוצרים',     value: summary.total,        bg: '#eef2ff' },
          { label: 'מוצרים בקירור',   value: summary.refrigerated, bg: '#d1fae5' },
          { label: 'מוצרים בהקפאה',   value: summary.frozen,       bg: '#dbeafe' },
          { label: 'מוצרים בארון',    value: summary.cabinet,      bg: '#fef9c3' },
          { label: 'פגי תוקף',        value: summary.expired,      bg: '#fde68a' },
        ].map((stat) => (
          <Grid item xs={6} md={2.4} key={stat.label}>
            <Paper sx={{ p: 2.5, borderRadius: '20px', backgroundColor: stat.bg }}>
              <Typography variant="subtitle2" sx={{ color: '#334155', mb: 0.5, textAlign: 'right', fontSize: '0.78rem' }}>
                {stat.label}
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', textAlign: 'right' }}>
                {loading ? '...' : stat.value}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', backgroundColor: '#fff' }}>
        {/* סינון */}
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems="flex-end" sx={{ mb: 3, gap: 2 }}>
          <TextField
            fullWidth
            placeholder="חפש מוצר לפי שם..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '16px', backgroundColor: '#f8fafc' } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={20} color="#94a3b8" />
                </InputAdornment>
              ),
            }}
          />
          {STORAGE_TABS.map((tab) => (
            <Button
              key={tab.value}
              variant={storageFilter === tab.value ? 'contained' : 'outlined'}
              onClick={() => setStorageFilter(tab.value)}
              sx={{ borderRadius: '16px', minWidth: 140, textTransform: 'capitalize', whiteSpace: 'nowrap' }}
            >
              {tab.label}
            </Button>
          ))}
        </Stack>

        {/* קטגוריות */}
        <Stack direction="row" flexWrap="wrap" spacing={1.5} sx={{ mb: 3 }}>
          {Object.entries(CATEGORY_DETAILS).map(([key, details]) => (
            <Chip
              key={key}
              label={`${details.icon} ${details.label}`}
              onClick={() => setSelectedCategory(key)}
              sx={{
                py: 2.2, px: 1, fontWeight: 'bold',
                backgroundColor: selectedCategory === key ? details.color : '#f8fafc',
                color: selectedCategory === key ? 'white' : '#475569',
                border: `1px solid ${selectedCategory === key ? details.color : '#e2e8f0'}`,
                '&:hover': { backgroundColor: selectedCategory === key ? details.color : '#f1f5f9' },
                cursor: 'pointer',
              }}
            />
          ))}
        </Stack>

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
          <Typography sx={{ color: '#475569', fontWeight: 700 }}>
            מוצרים שמוצגים: {loading ? 'טוען...' : filteredProducts.length}
          </Typography>
        </Stack>

        {/* מוצרים */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
            <CircularProgress />
          </Box>
        ) : filteredProducts.length === 0 ? (
          <Box sx={{ textAlign: 'center', color: '#94a3b8', border: '2px dashed #e2e8f0', p: 10, borderRadius: '24px' }}>
            <Typography>לא נמצאו מוצרים שמתאימים לסינון הנוכחי.</Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {filteredProducts.map((product) => {
              const id       = product.id || product._id;
              const name     = product.name || product.title || product.productName || 'מוצר ללא שם';
              const quantity = product.quantity ?? product.amount ?? '-';
              const category = product.category || product.type || 'כללי';
              const sType    = detectStorageType(product);
              const expiry   = product.expiryDate
                ? new Date(product.expiryDate).toLocaleDateString('he-IL')
                : 'לא קיים';
              const isExpired = product.expiryDate ? new Date(product.expiryDate) < new Date() : false;

              return (
                <Grid item xs={12} md={6} key={`${id}-${name}`}>
                  <Paper
                    elevation={1}
                    sx={{
                      p: 3, borderRadius: '20px',
                      backgroundColor: isExpired ? '#fff5f5' : '#f8fafc',
                      border: isExpired ? '1px solid #fca5a5' : '1px solid transparent',
                    }}
                  >
                    <Stack spacing={2}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 800, color: '#0f172a' }}>{name}</Typography>
                        <Stack direction="row" spacing={1}>
                          {isExpired && <Chip label="⌛ פג תוקף" color="error" size="small" />}
                          <Chip
                            label={`${storageIcon[sType]} ${storageLabel[sType]}`}
                            size="small"
                            sx={{
                              backgroundColor: sType === 'frozen' ? '#dbeafe' : sType === 'cabinet' ? '#fef9c3' : '#d1fae5',
                            }}
                          />
                        </Stack>
                      </Box>
                      <Typography sx={{ color: '#475569' }}>קטגוריה: <strong>{category}</strong></Typography>
                      <Typography sx={{ color: '#475569' }}>כמות: <strong>{quantity} {product.unit || ''}</strong></Typography>
                      <Typography sx={{ color: isExpired ? '#ef4444' : '#475569' }}>
                        פג תוקף: <strong>{expiry}</strong>
                      </Typography>

                      {/* עריכה ומחיקה – שף בלבד */}
                      {isChef && (
                        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ pt: 1 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Edit3 />}
                            onClick={() => navigate(`/inventory/edit/${id}`)}
                            sx={{ borderRadius: '14px', textTransform: 'capitalize' }}
                          >
                            ערוך
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            color="error"
                            startIcon={<Trash2 />}
                            onClick={() => removeItem(id)}
                            sx={{ borderRadius: '14px', textTransform: 'capitalize' }}
                          >
                            מחק
                          </Button>
                        </Stack>
                      )}
                    </Stack>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Paper>

      {/* חלון שגיאה */}
      <ErrorModal
        open={!!error}
        message={error}
        onClose={clearError}
        title="שגיאה בניהול מלאי"
      />
    </Box>
  );
}

// import React, { useMemo, useState } from 'react';
// import {
//   Box,
//   Tabs,
//   Tab,
//   TextField,
//   InputAdornment,
//   Chip,
//   Stack,
//   Typography,
//   Paper,
//   CircularProgress,
//   Grid,
//   Button,
// } from '@mui/material';
// import { useNavigate } from 'react-router-dom';
// import { useSelector } from 'react-redux';
// import { Search, RefreshCcw, Plus, Edit3, Trash2 } from 'lucide-react';
// import { useInventory } from '../../hooks/useInventory';

// export const CATEGORY_DETAILS = {
//   ALL: { label: 'הכל', color: '#64748b', icon: '📋' },
//   DAIRY: { label: 'מוצרי חלב', color: '#36D1F0', icon: '🥛' },
//   VEGETABLES: { label: 'ירקות', color: '#52D487', icon: '🥦' },
//   FRUITS: { label: 'פירות', color: '#FFB347', icon: '🍎' },
//   MEAT: { label: 'בשר', color: '#FF6B6B', icon: '🥩' },
//   BAKERY: { label: 'מאפים', color: '#D4A373', icon: '🥖' },
//   DRINKS: { label: 'משקאות', color: '#4A90E2', icon: '🥤' },
//   OTHER: { label: 'כללי', color: '#94A3B8', icon: '📦' },
// };

// export default function InventoryDashboard() {
//   const [storageType, setStorageType] = useState(0); // 0 = קירור, 1 = הקפאה
//   const [selectedCategory, setSelectedCategory] = useState('ALL');
//   const [searchTerm, setSearchTerm] = useState('');
//   const { products, loading, error, reload, removeItem } = useInventory();
//   const navigate = useNavigate();

//   // תפקיד המשתמש המחובר
//   const { user } = useSelector((state) => state.auth);
//   const isChef = user?.role === 'ROLE_CHEF';

//   const summary = useMemo(() => {
//     const total = products.length;
//     const frozen = products.filter((product) => {
//       const location = (product.storage || product.storageType || product.location || '').toString().toLowerCase();
//       return location.includes('freeze') || location.includes('freezer') || location.includes('הקפאה') || !!product.isFrozen;
//     }).length;
//     const refrigerated = total - frozen;
//     const expired = products.filter((product) => {
//       if (!product.expiryDate) return false;
//       return new Date(product.expiryDate) < new Date();
//     }).length;
//     return { total, frozen, refrigerated, expired };
//   }, [products]);

//   const filteredProducts = useMemo(() => {
//     const search = searchTerm.trim().toLowerCase();
//     return products.filter((product) => {
//       const name = (product.name || product.title || product.productName || '').toString().toLowerCase();
//       const category = (product.category || product.type || '').toString().toUpperCase();
//       const location = (product.storage || product.storageType || product.location || '').toString().toLowerCase();
//       const isFrozen =
//         location.includes('freeze') || location.includes('freezer') ||
//         location.includes('הקפאה') || !!product.isFrozen;

//       if (selectedCategory !== 'ALL' && category !== selectedCategory) return false;
//       if (storageType === 0 && isFrozen) return false;
//       if (storageType === 1 && !isFrozen) return false;
//       if (search && !name.includes(search)) return false;
//       return true;
//     });
//   }, [products, searchTerm, selectedCategory, storageType]);

//   return (
//     <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '1200px', margin: '0 auto' }}>
//       <Stack
//         direction="row"
//         alignItems="flex-end"
//         justifyContent="space-between"
//         flexWrap="wrap"
//         sx={{ mb: 3, gap: 2 }}
//       >
//         <Box>
//           <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b', textAlign: 'right' }}>
//             ניהול מלאי מקרר
//           </Typography>
//           <Typography sx={{ color: '#64748b', mt: 1, textAlign: 'right' }}>
//             {isChef
//               ? 'פיקוח על מלאי קירור והקפאה, עריכה, מחיקה וסינון מותאם אישית.'
//               : 'צפייה במלאי הקירור וההקפאה, חיפוש וסינון.'}
//           </Typography>
//         </Box>
//         <Stack direction="row" spacing={2} flexWrap="wrap">
//           {/* הוסף מוצר – שף בלבד */}
//           {isChef && (
//             <Button
//               variant="outlined"
//               startIcon={<Plus />}
//               onClick={() => navigate('/inventory/add')}
//               disabled={loading}
//               sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
//             >
//               הוסף מוצר
//             </Button>
//           )}
//           <Button
//             variant="contained"
//             startIcon={<RefreshCcw />}
//             onClick={reload}
//             disabled={loading}
//             sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
//           >
//             רענן מלאי
//           </Button>
//         </Stack>
//       </Stack>

//       {/* Stats */}
//       <Grid container spacing={2} sx={{ mb: 3 }}>
//         {[
//           { label: 'סה"כ מוצרים', value: summary.total, bg: '#eef2ff' },
//           { label: 'מוצרים בקירור', value: summary.refrigerated, bg: '#d1fae5' },
//           { label: 'מוצרים בהקפאה', value: summary.frozen, bg: '#fee2e2' },
//           { label: 'פגי תוקף', value: summary.expired, bg: '#fde68a' },
//         ].map((stat) => (
//           <Grid item xs={12} md={3} key={stat.label}>
//             <Paper sx={{ p: 3, borderRadius: '24px', backgroundColor: stat.bg }}>
//               <Typography variant="subtitle2" sx={{ color: '#334155', mb: 1, textAlign: 'right' }}>
//                 {stat.label}
//               </Typography>
//               <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', textAlign: 'right' }}>
//                 {loading ? '...' : stat.value}
//               </Typography>
//             </Paper>
//           </Grid>
//         ))}
//       </Grid>

//       <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}>
//         {/* Filter Row */}
//         <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems="flex-end" sx={{ mb: 3, gap: 2 }}>
//           <TextField
//             fullWidth
//             placeholder="חפש מוצר לפי שם..."
//             value={searchTerm}
//             onChange={(e) => setSearchTerm(e.target.value)}
//             sx={{ '& .MuiOutlinedInput-root': { borderRadius: '16px', backgroundColor: '#f8fafc' } }}
//             InputProps={{
//               startAdornment: (
//                 <InputAdornment position="start">
//                   <Search size={20} color="#94a3b8" />
//                 </InputAdornment>
//               ),
//             }}
//           />
//           <Button
//             variant={storageType === 0 ? 'contained' : 'outlined'}
//             onClick={() => setStorageType(0)}
//             sx={{ borderRadius: '16px', minWidth: 140, textTransform: 'capitalize' }}
//           >
//             ❄️ מוצרי קירור
//           </Button>
//           <Button
//             variant={storageType === 1 ? 'contained' : 'outlined'}
//             onClick={() => setStorageType(1)}
//             sx={{ borderRadius: '16px', minWidth: 140, textTransform: 'capitalize' }}
//           >
//             🧊 מוצרי הקפאה
//           </Button>
//         </Stack>

//         {/* Category chips */}
//         <Stack direction="row" flexWrap="wrap" spacing={1.5} sx={{ mb: 3 }}>
//           {Object.entries(CATEGORY_DETAILS).map(([key, details]) => (
//             <Chip
//               key={key}
//               label={`${details.icon} ${details.label}`}
//               onClick={() => setSelectedCategory(key)}
//               sx={{
//                 py: 2.2, px: 1, fontWeight: 'bold',
//                 backgroundColor: selectedCategory === key ? details.color : '#f8fafc',
//                 color: selectedCategory === key ? 'white' : '#475569',
//                 border: `1px solid ${selectedCategory === key ? details.color : '#e2e8f0'}`,
//                 '&:hover': { backgroundColor: selectedCategory === key ? details.color : '#f1f5f9' },
//                 cursor: 'pointer',
//               }}
//             />
//           ))}
//         </Stack>

//         <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
//           <Typography sx={{ color: '#475569', fontWeight: 700 }}>
//             מוצרים שמוצגים: {loading ? 'טוען...' : filteredProducts.length}
//           </Typography>
//           {error && (
//             <Typography sx={{ color: '#ef4444', fontWeight: 700 }}>שגיאה בטעינה: {error}</Typography>
//           )}
//         </Stack>

//         {/* Products Grid */}
//         {loading ? (
//           <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
//             <CircularProgress color="inherit" />
//           </Box>
//         ) : filteredProducts.length === 0 ? (
//           <Box sx={{ textAlign: 'center', color: '#94a3b8', border: '2px dashed #e2e8f0', p: 10, borderRadius: '24px' }}>
//             <Typography>לא נמצאו מוצרים שמתאימים לסינון הנוכחי.</Typography>
//           </Box>
//         ) : (
//           <Grid container spacing={2}>
//             {filteredProducts.map((product) => {
//               const name = product.name || product.title || product.productName || 'מוצר ללא שם';
//               const quantity = product.quantity ?? product.amount ?? product.count ?? '-';
//               const category = product.category || product.type || 'כללי';
//               const location = product.storage || product.storageType || product.location || 'לא ידוע';
//               const expiry = product.expiryDate
//                 ? new Date(product.expiryDate).toLocaleDateString('he-IL')
//                 : 'לא קיים';
//               const isFrozen =
//                 location.toString().toLowerCase().includes('freeze') ||
//                 location.toString().toLowerCase().includes('freezer') ||
//                 location.toString().toLowerCase().includes('הקפאה') ||
//                 !!product.isFrozen;
//               const isExpired = product.expiryDate ? new Date(product.expiryDate) < new Date() : false;

//               return (
//                 <Grid item xs={12} md={6} key={product.id || product._id || `${name}-${category}`}>
//                   <Paper elevation={1} sx={{ p: 3, borderRadius: '20px', backgroundColor: '#f8fafc' }}>
//                     <Stack spacing={2}>
//                       <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
//                         <Typography sx={{ fontWeight: 800, color: '#0f172a' }}>{name}</Typography>
//                         <Stack direction="row" spacing={1}>
//                           {isExpired && <Chip label="⌛ פג תוקף" color="error" size="small" />}
//                           <Chip label={isFrozen ? '❄️ הקפאה' : '🧊 קירור'} size="small" />
//                         </Stack>
//                       </Box>
//                       <Typography sx={{ color: '#475569' }}>קטגוריה: <strong>{category}</strong></Typography>
//                       <Typography sx={{ color: '#475569' }}>כמות: <strong>{quantity}</strong></Typography>
//                       <Typography sx={{ color: '#475569' }}>אחסון: <strong>{location}</strong></Typography>
//                       <Typography sx={{ color: '#475569' }}>פג תוקף: <strong>{expiry}</strong></Typography>

//                       {/* כפתורי עריכה ומחיקה – שף בלבד */}
//                       {isChef && (
//                         <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ pt: 1 }}>
//                           <Button
//                             size="small"
//                             variant="outlined"
//                             startIcon={<Edit3 />}
//                             onClick={() => navigate(`/inventory/edit/${product.id || product._id}`)}
//                             sx={{ borderRadius: '14px', textTransform: 'capitalize' }}
//                           >
//                             ערוך
//                           </Button>
//                           <Button
//                             size="small"
//                             variant="contained"
//                             color="error"
//                             startIcon={<Trash2 />}
//                             onClick={() => {
//                               if (window.confirm(`למחוק את ${name}?`)) {
//                                 removeItem(product.id || product._id);
//                               }
//                             }}
//                             sx={{ borderRadius: '14px', textTransform: 'capitalize' }}
//                           >
//                             מחק
//                           </Button>
//                         </Stack>
//                       )}
//                     </Stack>
//                   </Paper>
//                 </Grid>
//               );
//             })}
//           </Grid>
//         )}
//       </Paper>
//     </Box>
//   );
// }