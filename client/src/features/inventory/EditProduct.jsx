// src/features/inventory/EditProduct.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProductForm from './ProductForm';
import { fetchInventoryItem, updateInventoryItem } from '../../services/inventoryService';

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading]             = useState(true);
  const [serverError, setServerError]     = useState(null);
  const [submitting, setSubmitting]       = useState(false);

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
          cook:        product.cook ?? false,
          bake:        product.bake ?? false,
        });
      } catch (error) {
        setServerError(error.message || 'לא ניתן לטעון את הפריט.');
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
      const payload = {
        name: values.name,
        quantity: Number(values.quantity),
        unit: values.unit,
        category: values.category,
        expiryDate: values.expiryDate || null,

        // מקום האחסון נשלח במפורש; שינוי שלו (או של הקטגוריה) נשמר גם במילון הסיווג בשרת
        storageType: values.storageType,
        ...(values.storageType === 'FROZEN'
          ? {
              cook: Boolean(values.cook),
              bake: Boolean(values.bake),
            }
          : {}),
      };

      await updateInventoryItem(id, payload);
      navigate('/inventory');
    } catch (error) {
      setServerError(error.message || 'שגיאה בעדכון הפריט');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div style={{ display: 'flex', minHeight: 300, alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>טוען פריט לעריכה...</div>;
  }

  // הטעינה נכשלה – אין נתונים למלא בטופס, מציגים את השגיאה במקום טופס ריק
  if (!initialValues) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minHeight: 300, alignItems: 'center', justifyContent: 'center', color: '#b91c1c' }}>
        <span>{serverError || 'לא ניתן לטעון את הפריט.'}</span>
        <button type="button" onClick={() => navigate('/inventory')}>חזרה למלאי</button>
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

function deriveStorageType(product) {
  if (product.storageType) {
    const st = product.storageType.toUpperCase();
    if (st === 'FROZEN')       return 'FROZEN';
    if (st === 'CABINET')      return 'CABINET';
    if (st === 'REFRIGERATED') return 'REFRIGERATED';
  }
  if (product.cook != null || product.bake != null) return 'FROZEN';
  if (product.requiresRefrigeration === false) return 'CABINET';
  return 'REFRIGERATED';
}