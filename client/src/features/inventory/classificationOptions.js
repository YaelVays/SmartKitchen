// src/features/inventory/classificationOptions.js
// אפשרויות הסיווג של מוצר – משותפות לטופס עריכת מוצר ולחלון הסיווג של הקונה.
// הערכים (value) זהים ל-enum בשרת: Category ו-StorageType.

export const CATEGORY_OPTIONS = [
  { value: 'DAIRY',      label: 'מוצרי חלב' },
  { value: 'VEGETABLES', label: 'ירקות' },
  { value: 'FRUITS',     label: 'פירות' },
  { value: 'MEAT',       label: 'בשר' },
  { value: 'BAKERY',     label: 'מאפים' },
  { value: 'DRINKS',     label: 'משקאות' },
  { value: 'OTHER',      label: 'כללי' },
];

export const STORAGE_OPTIONS = [
  { value: 'REFRIGERATED', label: 'מקרר (קירור)' },
  { value: 'FROZEN',       label: 'מקפיא (הקפאה)' },
  { value: 'CABINET',      label: 'ארון / מדף' },
];
