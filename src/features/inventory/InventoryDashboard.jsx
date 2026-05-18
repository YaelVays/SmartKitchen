import React, { useState } from 'react';
import { 
  Box, Tabs, Tab, TextField, InputAdornment, 
  Chip, Stack, Typography, Paper 
} from '@mui/material';
import { Search } from 'lucide-react';

export const CATEGORY_DETAILS = {
  ALL: { label: 'הכל', color: '#64748b', icon: '📋' },
  DAIRY: { label: 'מוצרי חלב', color: '#36D1F0', icon: '🥛' },
  VEGETABLES: { label: 'ירקות', color: '#52D487', icon: '🥦' },
  FRUITS: { label: 'פירות', color: '#FFB347', icon: '🍎' },
  MEAT: { label: 'בשר', color: '#FF6B6B', icon: '🥩' },
  BAKERY: { label: 'מאפים', color: '#D4A373', icon: '🥖' },
  DRINKS: { label: 'משקאות', color: '#4A90E2', icon: '🥤' },
  OTHER: { label: 'כללי', color: '#94A3B8', icon: '📦' },
};

export default function InventoryDashboard() {
  const [storageType, setStorageType] = useState(0); // 0 = קירור, 1 = הקפאה
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* כותרת הדף */}
      <Typography variant="h4" sx={{ fontWeight: 900, mb: 3, color: '#1e293b', textAlign: 'right' }}>
        ניהול מלאי מקרר
      </Typography>

      <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}>
        
        {/* שורת חיפוש */}
        <TextField
          fullWidth
          placeholder="חפש מוצר לפי שם..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ 
            mb: 4,
            '& .MuiOutlinedInput-root': {
              borderRadius: '16px',
              backgroundColor: '#f8fafc'
            }
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search size={20} color="#94a3b8" />
              </InputAdornment>
            ),
          }}
        />

        {/* בחירת קירור / הקפאה */}
        <Tabs 
          value={storageType} 
          onChange={(e, newValue) => setStorageType(newValue)}
          sx={{ 
            mb: 4,
            borderBottom: '1px solid #f1f5f9',
            '& .MuiTab-root': { fontWeight: 'bold', fontSize: '1rem', px: 4 }
          }}
        >
          <Tab label="❄️ מוצרי קירור" />
          <Tab label="🧊 מוצרי הקפאה" />
        </Tabs>

        {/* סינון קטגוריות */}
        <Typography variant="subtitle2" sx={{ mb: 2, color: '#64748b', fontWeight: 'bold', textAlign: 'right' }}>
          סינון לפי קטגוריה:
        </Typography>
        
        <Stack 
          direction="row" 
          spacing={1.5} 
          sx={{ 
            overflowX: 'auto', 
            pb: 2,
            mb: 2,
            '&::-webkit-scrollbar': { height: '6px' },
            '&::-webkit-scrollbar-thumb': { backgroundColor: '#e2e8f0', borderRadius: '10px' }
          }}
        >
          {Object.entries(CATEGORY_DETAILS).map(([key, details]) => (
            <Chip
              key={key}
              label={`${details.icon} ${details.label}`}
              onClick={() => setSelectedCategory(key)}
              sx={{
                py: 2.5,
                px: 1,
                fontWeight: 'bold',
                backgroundColor: selectedCategory === key ? details.color : '#f8fafc',
                color: selectedCategory === key ? 'white' : '#475569',
                border: `1px solid ${selectedCategory === key ? details.color : '#e2e8f0'}`,
                '&:hover': { backgroundColor: selectedCategory === key ? details.color : '#f1f5f9' }
              }}
            />
          ))}
        </Stack>
      </Paper>

      {/* כאן תבוא הטבלה בהמשך */}
      <Box sx={{ mt: 4, textAlign: 'center', color: '#94a3b8', border: '2px dashed #e2e8f0', p: 10, borderRadius: '24px' }}>
        <Typography>כאן יוצגו המוצרים לאחר הסינון...</Typography>
      </Box>

    </Box>
  );
}