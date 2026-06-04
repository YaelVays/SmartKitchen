// src/features/inventory/AddProduct.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductForm from './ProductForm';
import { createInventoryItem } from '../../services/inventoryService';

const initialValues = {
  name:        '',
  quantity:    '',
  unit:        '',
  category:    'OTHER',
  storageType: 'REFRIGERATED',
  expiryDate:  '',
};

/**
 * הוספת מוצר – גם שף וגם קונה יכולים להוסיף.
 * storageType:
 *  REFRIGERATED → requiresRefrigeration: true (PerishableItem)
 *  FROZEN       → cook: false, bake: false   (FrozenItem)
 *  CABINET      → requiresRefrigeration: false, expiryDate: null (PerishableItem ללא קירור)
 */
export default function AddProduct() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting]   = useState(false);

  const handleSubmit = async (formData) => {
    setServerError(null);
    setSubmitting(true);

    try {
      let payload;

      if (formData.storageType === 'FROZEN') {
        payload = {
          name:     formData.name,
          quantity: Number(formData.quantity),
          unit:     formData.unit,
          category: formData.category,
          expiryDate: null,
          cook: false,
          bake: false,
          requiresRefrigeration: null,
        };
      } else if (formData.storageType === 'CABINET') {
        payload = {
          name:     formData.name,
          quantity: Number(formData.quantity),
          unit:     formData.unit,
          category: formData.category,
          expiryDate: null,
          requiresRefrigeration: false, // PerishableItem ללא קירור – מייצג ארון
          cook: null,
          bake: null,
        };
      } else {
        // REFRIGERATED
        payload = {
          name:     formData.name,
          quantity: Number(formData.quantity),
          unit:     formData.unit,
          category: formData.category,
          expiryDate: formData.expiryDate || null,
          requiresRefrigeration: true,
          cook: null,
          bake: null,
        };
      }

      await createInventoryItem(payload);
      navigate('/inventory');
    } catch (error) {
      setServerError(translateAddError(error.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductForm
      initialValues={initialValues}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/inventory')}
      submitLabel="שמור מוצר"
      title="הוסף מוצר חדש"
      serverError={serverError}
      submitting={submitting}
    />
  );
}

function translateAddError(msg) {
  if (!msg) return 'שגיאה לא ידועה בהוספת המוצר';
  const lower = msg.toLowerCase();
  if (lower.includes('name is required'))     return 'שם המוצר הוא שדה חובה.';
  if (lower.includes('quantity'))             return 'הכמות שהוזנה אינה תקינה. יש להזין מספר חיובי.';
  if (lower.includes('unit is required'))     return 'יש לציין יחידת מידה.';
  if (lower.includes('category is required')) return 'יש לבחור קטגוריה.';
  if (lower.includes('expiry'))               return 'תאריך התפוגה אינו תקין. חייב להיות היום או בעתיד.';
  if (lower.includes('unauthorized') || lower.includes('403')) return 'אין לך הרשאה להוסיף מוצרים.';
  return msg;
}

// import { useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import ProductForm from './ProductForm';
// import { createInventoryItem } from '../../services/inventoryService';

// const initialValues = {
//   name: '',
//   quantity: '',
//   unit: '',
//   category: 'OTHER',
//   storageType: 'REFRIGERATED',
//   expiryDate: '',
// };

// export default function AddProduct() {
//   const navigate = useNavigate();
//   const [serverError, setServerError] = useState(null);
//   const [submitting, setSubmitting] = useState(false);

//   const handleSubmit = async (formData) => {
//     setServerError(null);
//     setSubmitting(true);

//     try {
//       const payload = {
//         name: formData.name,
//         quantity: Number(formData.quantity),
//         unit: formData.unit,
//         category: formData.category,
//         expiryDate: formData.storageType === 'REFRIGERATED' ? formData.expiryDate : null,
//         requiresRefrigeration: formData.storageType === 'REFRIGERATED',
//         cook: formData.storageType === 'FROZEN' ? false : null,
//         bake: formData.storageType === 'FROZEN' ? false : null,
//       };

//       await createInventoryItem(payload);
//       navigate('/inventory'); 
//     } catch (error) {
//       setServerError(error.message || 'שגיאה בשרת');
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   return (
//     <ProductForm
//       initialValues={initialValues}
//       onSubmit={handleSubmit}
//       onCancel={() => navigate('/inventory')}
//       submitLabel="שמור מוצר"
//       title="הוסף מוצר חדש"
//       serverError={serverError}
//       submitting={submitting}
//     />
//   );
// }
