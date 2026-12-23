import { useSelector } from 'react-redux';
import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Login from './features/auth/Login';
import Register from './features/auth/Register';
import MainLayout from './layouts/MainLayout';
import InventoryDashboard from './features/inventory/InventoryDashboard';
import ShoppingList from './features/shopping-list/ShoppingList';
import AddProduct from './features/inventory/AddProduct';
import EditProduct from './features/inventory/EditProduct';
import RecipesList from './features/recipes/RecipesList';
import KitchenTeam from './features/kitchen/KitchenTeam';

function App() {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const isChef = user?.role === 'ROLE_CHEF';
  
  const [view, setView] = useState('login');

  if (!isAuthenticated) {
    return view === 'login' 
      ? <Login onSwitchPage={() => setView('register')} /> 
      : <Register onSwitchPage={() => setView('login')} />;
  }

  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/inventory" replace />} />
        
        <Route path="/inventory" element={<InventoryDashboard />} />
        {/* מסכי השף בלבד – משתמש אחר שמקליד את הכתובת מוחזר ללוח המלאי */}
        <Route path="/inventory/add" element={isChef ? <AddProduct /> : <Navigate to="/inventory" replace />} />
        <Route path="/inventory/edit/:id" element={isChef ? <EditProduct /> : <Navigate to="/inventory" replace />} />
        
        <Route path="/shopping" element={<ShoppingList />} />
        
        <Route path="/recipes" element={<RecipesList />} />

        <Route path="/team" element={<KitchenTeam />} />
        
        <Route path="*" element={<Navigate to="/inventory" replace />} />
      </Routes>
    </MainLayout>
  );
}

export default App;