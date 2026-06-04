// src/features/inventory/ProductForm.jsx
import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Box, Grid, TextField, MenuItem, Button, Stack,
  FormControl, FormLabel, RadioGroup, FormControlLabel,
  Radio, Alert, Typography, Paper,
} from '@mui/material';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

const CATEGORY_OPTIONS = [
  { value: 'DAIRY',      label: 'מוצרי חלב' },
  { value: 'VEGETABLES', label: 'ירקות'     },
  { value: 'FRUITS',     label: 'פירות'     },
  { value: 'MEAT',       label: 'בשר'       },
  { value: 'BAKERY',     label: 'מאפים'     },
  { value: 'DRINKS',     label: 'משקאות'    },
  { value: 'OTHER',      label: 'כללי'      },
];

/**
 * STORAGE_OPTIONS:
 *  REFRIGERATED – קירור
 *  FROZEN       – הקפאה (נכנס ל-FrozenItem בשרת)
 *  CABINET      – ארון / מדף
 */
const STORAGE_OPTIONS = [
  { value: 'REFRIGERATED', label: '❄️ קירור'    },
  { value: 'FROZEN',       label: '🧊 הקפאה'   },
  { value: 'CABINET',      label: '🗄️ ארון / מדף' },
];

const schema = yup.object({
  name: yup.string().trim().required('שם המוצר נדרש'),
  quantity: yup
    .number()
    .typeError('כמות חייבת להיות מספר')
    .positive('כמות חייבת להיות חיובית')
    .required('כמות נדרשת'),
  unit:     yup.string().trim().required('יחידה נדרשת'),
  category: yup.string().required('קטגוריה נדרשת'),
  storageType: yup
    .string()
    .oneOf(['REFRIGERATED', 'FROZEN', 'CABINET'], 'בחר סוג אחסון תקין')
    .required('סוג אחסון נדרש'),
  expiryDate: yup.string().when('storageType', {
    is: 'REFRIGERATED',
    then:      (s) => s.required('תאריך תפוגה נדרש למוצרי קירור'),
    otherwise: (s) => s.nullable().notRequired(),
  }),
});

export default function ProductForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  title,
  serverError,
  submitting,
}) {
  const {
    register, control, handleSubmit, watch, reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: initialValues || {},
  });

  useEffect(() => {
    if (initialValues) {
      reset({
        ...initialValues,
        expiryDate: initialValues.expiryDate || '',
        unit:       initialValues.unit       || '',
        name:       initialValues.name       || '',
      });
    }
  }, [initialValues, reset]);

  const storageType = watch('storageType');

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '900px', margin: '0 auto' }}>
      <Paper sx={{ p: 4, borderRadius: '24px', backgroundColor: '#ffffff' }}>
        <Stack spacing={3}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" spacing={2}>
            <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b' }}>
              {title}
            </Typography>
            <Button
              variant="outlined"
              startIcon={<ArrowLeft />}
              onClick={onCancel}
              sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
            >
              חזור
            </Button>
          </Stack>

          {serverError && <Alert severity="error">{serverError}</Alert>}

          <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
            <Grid container spacing={3}>
              {/* שם */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth label="שם מוצר"
                  {...register('name')}
                  error={!!errors.name}
                  helperText={errors.name?.message}
                />
              </Grid>
              {/* כמות */}
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth label="כמות" type="number"
                  inputProps={{ min: 0, step: 'any' }}
                  {...register('quantity')}
                  error={!!errors.quantity}
                  helperText={errors.quantity?.message}
                />
              </Grid>
              {/* יחידה */}
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth label="יחידה גרם, קג, ליטר..."
                  {...register('unit')}
                  error={!!errors.unit}
                  helperText={errors.unit?.message}
                />
              </Grid>
              {/* קטגוריה */}
              <Grid item xs={12} md={6}>
                <TextField
                  select fullWidth label="קטגוריה"
                  {...register('category')}
                  error={!!errors.category}
                  helperText={errors.category?.message}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              {/* סוג אחסון */}
              <Grid item xs={12} md={6}>
                <FormControl component="fieldset" error={!!errors.storageType} sx={{ width: '100%' }}>
                  <FormLabel component="legend" sx={{ fontWeight: 700, mb: 1 }}>
                    סוג אחסון
                  </FormLabel>
                  <Controller
                    name="storageType"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup row {...field}>
                        {STORAGE_OPTIONS.map((opt) => (
                          <FormControlLabel
                            key={opt.value}
                            value={opt.value}
                            control={<Radio />}
                            label={opt.label}
                          />
                        ))}
                      </RadioGroup>
                    )}
                  />
                  {errors.storageType && (
                    <Typography variant="caption" color="error">
                      {errors.storageType.message}
                    </Typography>
                  )}
                </FormControl>
              </Grid>
              {/* תאריך תפוגה – רק לקירור */}
              {storageType === 'REFRIGERATED' && (
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth label="תאריך פג תוקף"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    {...register('expiryDate')}
                    error={!!errors.expiryDate}
                    helperText={errors.expiryDate?.message}
                  />
                </Grid>
              )}
            </Grid>

            <Stack direction="row" justifyContent="flex-end" spacing={2} sx={{ mt: 4 }}>
              <Button
                variant="contained" type="submit"
                disabled={submitting}
                startIcon={<CheckCircle2 />}
                sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
              >
                {submitting ? 'שומר...' : submitLabel}
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}

// import { useEffect } from 'react';
// import { useForm, Controller } from 'react-hook-form';
// import { yupResolver } from '@hookform/resolvers/yup';
// import * as yup from 'yup';
// import {
//   Box,
//   Grid,
//   TextField,
//   MenuItem,
//   Button,
//   Stack,
//   FormControl,
//   FormLabel,
//   RadioGroup,
//   FormControlLabel,
//   Radio,
//   Alert,
//   Typography,
//   Paper,
// } from '@mui/material';
// import { ArrowLeft, CheckCircle2 } from 'lucide-react';

// const CATEGORY_OPTIONS = [
//   { value: 'DAIRY', label: 'מוצרי חלב' },
//   { value: 'VEGETABLES', label: 'ירקות' },
//   { value: 'FRUITS', label: 'פירות' },
//   { value: 'MEAT', label: 'בשר' },
//   { value: 'BAKERY', label: 'מאפים' },
//   { value: 'DRINKS', label: 'משקאות' },
//   { value: 'OTHER', label: 'כללי' },
// ];

// // ✅ תיקון שגיאת ה-Yup: שימוש בפונקציות חץ עבור then ו-otherwise
// const schema = yup.object({
//   name: yup.string().trim().required('שם המוצר נדרש'),
//   quantity: yup
//     .number()
//     .typeError('כמות חייבת להיות מספר')
//     .positive('כמות חייבת להיות חיובית')
//     .required('כמות נדרשת'),
//   unit: yup.string().trim().required('יחידה נדרשת'),
//   category: yup.string().required('קטגוריה נדרשת'),
//   storageType: yup.string().oneOf(['REFRIGERATED', 'FROZEN']).required('סוג אחסון נדרש'),
//   expiryDate: yup.string().when('storageType', {
//     is: 'REFRIGERATED',
//     then: (schema) => schema.required('תאריך תפוגה נדרש'),
//     otherwise: (schema) => schema.nullable().notRequired(),
//   }),
// });

// export default function ProductForm({
//   initialValues,
//   onSubmit,
//   onCancel,
//   submitLabel,
//   title,
//   serverError,
//   submitting,
// }) {
//   const {
//     register,
//     control,
//     handleSubmit,
//     watch,
//     reset,
//     formState: { errors },
//   } = useForm({
//     resolver: yupResolver(schema),
//     defaultValues: initialValues || {},
//   });

//   useEffect(() => {
//     if (initialValues) {
//       // מוודאים שאם משהו הגיע כ-null מהשרת (כמו expiryDate במוצר קפוא), הוא יהפוך למחרוזת ריקה כדי למנוע את אזהרת ה-React
//       const sanitizedValues = {
//         ...initialValues,
//         expiryDate: initialValues.expiryDate || '',
//         unit: initialValues.unit || '',
//         name: initialValues.name || '',
//       };
//       reset(sanitizedValues);
//     }
//   }, [initialValues, reset]);

//   const storageType = watch('storageType');

//   return (
//     <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '900px', margin: '0 auto' }}>
//       <Paper sx={{ p: 4, borderRadius: '24px', backgroundColor: '#ffffff' }}>
//         <Stack spacing={3}>
//           <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" spacing={2}>
//             <div>
//               <Typography variant="h4" sx={{ fontWeight: 900, color: '#1e293b' }}>
//                 {title}
//               </Typography>
//             </div>
//             <Button
//               variant="outlined"
//               startIcon={<ArrowLeft />}
//               onClick={onCancel}
//               sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
//             >
//               חזור
//             </Button>
//           </Stack>

//           {serverError && <Alert severity="error">{serverError}</Alert>}

//           <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
//             <Grid container spacing={3}>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   label="שם מוצר"
//                   {...register('name')}
//                   error={!!errors.name}
//                   helperText={errors.name?.message}
//                 />
//               </Grid>
//               <Grid item xs={12} md={3}>
//                 <TextField
//                   fullWidth
//                   label="כמות"
//                   type="number"
//                   inputProps={{ min: 0, step: 'any' }}
//                   {...register('quantity')}
//                   error={!!errors.quantity}
//                   helperText={errors.quantity?.message}
//                 />
//               </Grid>
//               <Grid item xs={12} md={3}>
//                 <TextField
//                   fullWidth
//                   label="יחידה"
//                   {...register('unit')}
//                   error={!!errors.unit}
//                   helperText={errors.unit?.message}
//                 />
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   select
//                   fullWidth
//                   label="קטגוריה"
//                   {...register('category')}
//                   error={!!errors.category}
//                   helperText={errors.category?.message}
//                 >
//                   {CATEGORY_OPTIONS.map((option) => (
//                     <MenuItem key={option.value} value={option.value}>
//                       {option.label}
//                     </MenuItem>
//                   ))}
//                 </TextField>
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <FormControl component="fieldset" sx={{ width: '100%' }}>
//                   <FormLabel component="legend">סוג אחסון</FormLabel>
//                   <Controller
//                     name="storageType"
//                     control={control}
//                     render={({ field }) => (
//                       <RadioGroup row {...field}>
//                         <FormControlLabel value="REFRIGERATED" control={<Radio />} label="קירור" />
//                         <FormControlLabel value="FROZEN" control={<Radio />} label="הקפאה" />
//                       </RadioGroup>
//                     )}
//                   />
//                 </FormControl>
//               </Grid>
              
//               {storageType === 'REFRIGERATED' && (
//                 <Grid item xs={12} md={6}>
//                   <TextField
//                     fullWidth
//                     label="תאריך פג תוקף"
//                     type="date"
//                     InputLabelProps={{ shrink: true }}
//                     {...register('expiryDate')}
//                     error={!!errors.expiryDate}
//                     helperText={errors.expiryDate?.message}
//                   />
//                 </Grid>
//               )}
//             </Grid>

//             <Stack direction="row" justifyContent="flex-end" spacing={2} sx={{ mt: 4 }}>
//               <Button
//                 variant="contained"
//                 type="submit"
//                 disabled={submitting}
//                 startIcon={<CheckCircle2 />}
//                 sx={{ borderRadius: '16px', textTransform: 'capitalize' }}
//               >
//                 {submitLabel}
//               </Button>
//             </Stack>
//           </Box>
//         </Stack>
//       </Paper>
//     </Box>
//   );
// }
