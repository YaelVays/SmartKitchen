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

function App() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  
  // view: שולט על דף ההתחברות (Login/Register)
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
        <Route path="/inventory/add" element={<AddProduct />} />
        <Route path="/inventory/edit/:id" element={<EditProduct />} />
        <Route path="/shopping" element={<ShoppingList />} />
        <Route path="*" element={<Navigate to="/inventory" replace />} />
      </Routes>
    </MainLayout>
  );
}

export default App;