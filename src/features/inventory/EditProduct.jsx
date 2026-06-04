// src/features/inventory/EditProduct.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProductForm from './ProductForm';
import { fetchInventoryItem, updateInventoryItem } from '../../services/inventoryService';

/**
 * ממפה את סוג האחסון שמגיע מהשרת לערך תצוגה:
 * - FrozenItem (cook/bake קיים)   → FROZEN
 * - PerishableItem requiresRefrigeration=false → CABINET
 * - PerishableItem requiresRefrigeration=true  → REFRIGERATED
 */
function deriveStorageType(product) {
  // אם השרת מחזיר שדה storageType מפורש
  if (product.storageType) {
    const st = product.storageType.toUpperCase();
    if (st === 'FROZEN')       return 'FROZEN';
    if (st === 'CABINET')      return 'CABINET';
    if (st === 'REFRIGERATED') return 'REFRIGERATED';
  }
  // FrozenItem – יש לו cook/bake
  if (product.cook !== undefined || product.bake !== undefined) return 'FROZEN';
  // PerishableItem – לפי requiresRefrigeration
  if (product.requiresRefrigeration === false) return 'CABINET';
  return 'REFRIGERATED';
}

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading]       = useState(true);
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting]  = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setServerError(null);
      try {
        const product = await fetchInventoryItem(id);
        setInitialValues({
          name:        product.name       || '',
          quantity:    product.quantity   ?? '',
          unit:        product.unit       || '',
          category:    product.category   || 'OTHER',
          storageType: deriveStorageType(product),
          expiryDate:  product.expiryDate ? product.expiryDate.split('T')[0] : '',
        });
      } catch (error) {
        setServerError(error.message || 'לא ניתן לטעון את הפריט. ייתכן שנמחק.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    setServerError(null);

    try {
      let payload;

      if (values.storageType === 'FROZEN') {
        payload = {
          name:     values.name,
          quantity: Number(values.quantity),
          unit:     values.unit,
          category: values.category,
          expiryDate: null,
          cook: false,
          bake: false,
          requiresRefrigeration: null,
        };
      } else if (values.storageType === 'CABINET') {
        payload = {
          name:     values.name,
          quantity: Number(values.quantity),
          unit:     values.unit,
          category: values.category,
          expiryDate: null,
          requiresRefrigeration: false,
          cook: null,
          bake: null,
        };
      } else {
        payload = {
          name:     values.name,
          quantity: Number(values.quantity),
          unit:     values.unit,
          category: values.category,
          expiryDate: values.expiryDate || null,
          requiresRefrigeration: true,
          cook: null,
          bake: null,
        };
      }

      await updateInventoryItem(id, payload);
      navigate('/inventory');
    } catch (error) {
      setServerError(error.message || 'שגיאה בעדכון הפריט');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: 300, alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
        טוען פריט לעריכה...
      </div>
    );
  }

  return (
    <ProductForm
      initialValues={initialValues}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/inventory')}
      submitLabel="עדכן מוצר"
      title="ערוך מוצר"
      serverError={serverError}
      submitting={submitting}
    />
  );
}

// import { useEffect, useState } from 'react';
// import { useNavigate, useParams } from 'react-router-dom';
// import ProductForm from './ProductForm';
// import { fetchInventoryItem, updateInventoryItem } from '../../services/inventoryService';

// export default function EditProduct() { 
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const [initialValues, setInitialValues] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [serverError, setServerError] = useState(null);
//   const [submitting, setSubmitting] = useState(false);

//   useEffect(() => {
//     const load = async () => {
//       setLoading(true);
//       setServerError(null);
//       try {
//         const product = await fetchInventoryItem(id);
//         setInitialValues({
//           name: product.name || '',
//           quantity: product.quantity ?? '',
//           unit: product.unit || '',
//           category: product.category || 'OTHER',
//           storageType: product.storage || product.storageType || 'REFRIGERATED',
//           expiryDate: product.expiryDate ? product.expiryDate.split('T')[0] : '',
//         });
//       } catch (error) {
//         setServerError(error.message || 'לא ניתן לטעון את הפריט');
//       } finally {
//         setLoading(false);
//       }
//     };

//     load();
//   }, [id]);

//   const handleSubmit = async (values) => {
//     setSubmitting(true);
//     setServerError(null);

//     try {
//       const payload = {
//         name: values.name,
//         quantity: Number(values.quantity),
//         unit: values.unit,
//         category: values.category,
//         expiryDate: values.storageType === 'REFRIGERATED' ? values.expiryDate : null,
//         requiresRefrigeration: values.storageType === 'REFRIGERATED',
//         cook: values.storageType === 'FROZEN' ? false : null,
//         bake: values.storageType === 'FROZEN' ? false : null,
//       };

//       await updateInventoryItem(id, payload);
//       navigate('/inventory');
//     } catch (error) {
//       setServerError(error.message || 'שגיאה בעדכון הפריט');
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="flex min-h-[300px] items-center justify-center text-slate-500">
//         טוען פריט לעריכה...
//       </div>
//     );
//   }

//   return (
//     <ProductForm
//       initialValues={initialValues}
//       onSubmit={handleSubmit}
//       onCancel={() => navigate('/inventory')}
//       submitLabel="עדכן מוצר"
//       title="ערוך מוצר"
//       serverError={serverError}
//       submitting={submitting}
//     />
//   );
// }
