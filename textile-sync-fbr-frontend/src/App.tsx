import * as React from 'react';
import { useState, useEffect } from 'react';
import './App.css';

// Import components
import Alert from './components/Alert';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import InvoiceList from './components/InvoiceList';
import InvoiceForm from './components/InvoiceForm';
import TodoList from './components/TodoList';
import ProductList from './components/ProductList';
import CustomerList from './components/CustomerList';
import Report from './components/Report';
import Login from './components/Login';
import FBRResponseViewer from './components/FBRResponseViewer';
import RealtimeDashboard from './components/RealtimeDashboard';

// Import API service
import { API } from './services/api';

interface Alert {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface UserSession {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

const App: React.FC = () => {
  // State management
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  
  // Effect for dark mode
  useEffect(() => {
    const isDark = localStorage.getItem('darkMode') === 'true';
    setDarkMode(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('darkMode', String(newMode));
    document.documentElement.classList.toggle('dark', newMode);
  };

  // Add alert
  const addAlert = (message: string, type: Alert['type'] = 'info') => {
    const newAlert = {
      id: Date.now(),
      message,
      type
    };
    setAlerts(prev => [...prev, newAlert]);

    // Auto remove after 5 seconds
    setTimeout(() => {
      setAlerts(prev => prev.filter(alert => alert.id !== newAlert.id));
    }, 5000);
  };

  // Remove alert
  const removeAlert = (id: number) => {
    setAlerts(prev => prev.filter(alert => alert.id !== id));
  };

  // Effect for user session
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      setUserSession({
        token,
        user: {
          id: '1', // This would come from actual auth response
          name: 'Demo User',
          email: 'demo@example.com'
        }
      });
      addAlert('Welcome back!', 'success');
    }
  }, []);

  // Login success handler
  const handleLoginSuccess = (token: string, user: { id: string; name: string; email: string }) => {
    setUserSession({ token, user });
    setShowLogin(false);
    addAlert('Logged in successfully', 'success');
  };

  // Logout handler
  const handleLogout = () => {
    API.logout();
    setUserSession(null);
    setCurrentPage('dashboard');
    addAlert('Logged out successfully', 'info');
  };

  // Navigation handler
  const handleNavigation = (page: string) => {
    if (!userSession && page !== 'dashboard') {
      addAlert('Please log in to access this feature', 'warning');
      setShowLogin(true);
      return;
    }
    setCurrentPage(page);
  };

  // Render current page
  const renderCurrentPage = () => {
    if (showLogin) {
      return <Login onLoginSuccess={handleLoginSuccess} />;
    }

    if (!userSession && currentPage !== 'dashboard') {
      setCurrentPage('dashboard');
      return <Dashboard />;
    }

    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'invoices':
        return <InvoiceList />;
      case 'new-invoice':
        return <InvoiceForm />;
      case 'customers':
        return <CustomerList />;
      case 'products':
        return <ProductList />;
      case 'tasks':
        return <TodoList />;
      case 'reports':
        return <Report />;
      case 'fbr-responses':
        return <FBRResponseViewer />;
      case 'realtime':
        return <RealtimeDashboard />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'dark' : ''}`}>
      <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Alert Container */}
        <div className="fixed top-4 right-4 z-50 space-y-2">
          {alerts.map(alert => (
            <Alert
              key={alert.id}
              message={alert.message}
              type={alert.type}
              onClose={() => removeAlert(alert.id)}
            />
          ))}
        </div>

        {/* Navigation */}
        <Navbar
          currentPage={currentPage}
          onNavigate={handleNavigation}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onLogout={handleLogout}
          userSession={userSession}
        />

        {/* Main Content */}
        <main className="flex-grow p-4">
          {renderCurrentPage()}
        </main>

        {/* Footer */}
        <footer className="py-4 px-6 bg-white dark:bg-gray-800 shadow-inner">
          <p className="text-center text-gray-600 dark:text-gray-400">
            © 2024 TextileSync-FBR Enterprise. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
};

export default App;
