import { useSelector } from 'react-redux';
import { useState } from 'react';
import Login from './features/auth/Login';
import Register from './features/auth/Register';
import MainLayout from './layouts/MainLayout';
import InventoryDashboard from './features/inventory/InventoryDashboard';

function App() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  
  // view: שולט על דף ההתחברות (Login/Register)
  const [view, setView] = useState('login');
  
  // currentPage: שולט על התוכן המוצג בתוך ה-MainLayout לאחר ההתחברות
  const [currentPage, setCurrentPage] = useState('HOME');

  // 1. טיפול במשתמש שאינו מחובר
  if (!isAuthenticated) {
    return view === 'login' 
      ? <Login onSwitchPage={() => setView('register')} /> 
      : <Register onSwitchPage={() => setView('login')} />;
  }

  // 2. טיפול במשתמש מחובר - ניתוב בתוך ה-Layout
  const renderContent = () => {
    switch (currentPage) {
      case 'HOME':
        return <InventoryDashboard />;
      case 'SHOPPING':
        return (
          <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center">
            <h2 className="text-2xl font-black text-slate-800">🛒 רשימת קניות</h2>
            <p className="text-slate-500 mt-2">רכיב רשימת הקניות יפותח בקרוב...</p>
          </div>
        );
      default:
        return <InventoryDashboard />;
    }
  };

  return (
    <MainLayout onNavigate={setCurrentPage} currentPage={currentPage}>
      {renderContent()}
    </MainLayout>
  );
}

export default App;