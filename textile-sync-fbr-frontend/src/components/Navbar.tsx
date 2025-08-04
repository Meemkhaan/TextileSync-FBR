import * as React from 'react';

interface NavbarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout: () => void;
  userSession: {
    token: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
  } | null;
}

const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  onLogout,
  userSession
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'chart-pie' },
    { id: 'realtime', label: 'Real-Time', icon: 'bolt' },
    { id: 'invoices', label: 'Invoices', icon: 'file-invoice-dollar' },
    { id: 'fbr-responses', label: 'FBR Responses', icon: 'receipt' },
    { id: 'customers', label: 'Customers', icon: 'users' },
    { id: 'products', label: 'Products', icon: 'box' },
    { id: 'tasks', label: 'Tasks', icon: 'tasks' },
    { id: 'reports', label: 'Reports', icon: 'chart-bar' }
  ];

  return (
    <nav className="bg-white dark:bg-gray-800 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex-shrink-0 flex items-center">
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              TextileSync
              <span className="text-gray-600 dark:text-gray-400">FBR</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">Enterprise</span>
            </span>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-center space-x-4">
              {navItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`${currentPage === item.id
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-gray-700'
                    } px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 flex items-center`}
                >
                  <i className={`fas fa-${item.icon} mr-2`}></i>
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right side buttons */}
          <div className="flex items-center space-x-4">
            {/* New Invoice Button */}
            {userSession && (
              <button
                onClick={() => onNavigate('new-invoice')}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 flex items-center"
              >
                <i className="fas fa-plus mr-2"></i>
                New Invoice
              </button>
            )}

            {/* Dark Mode Toggle */}
            <button
              onClick={onToggleDarkMode}
              className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 p-2 rounded-full transition-colors duration-200"
              aria-label="Toggle dark mode"
            >
              <i className={`fas fa-${darkMode ? 'sun' : 'moon'} text-xl`}></i>
            </button>

            {/* User Menu */}
            <div className="relative">
              {userSession ? (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {userSession.user.name}
                  </span>
                  <button
                    onClick={onLogout}
                    className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 flex items-center"
                  >
                    <i className="fas fa-sign-out-alt mr-2"></i>
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 flex items-center"
                >
                  <i className="fas fa-sign-in-alt mr-2"></i>
                  Login
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile menu button */}
        <div className="-mr-2 flex md:hidden">
          <button className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-white">
            <span className="sr-only">Open main menu</span>
            <i className="fas fa-bars"></i>
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      <div className="md:hidden">
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`${currentPage === item.id
                ? 'bg-blue-500 text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-gray-700'
                } block px-3 py-2 rounded-md text-base font-medium w-full text-left transition-colors duration-200`}
            >
              <i className={`fas fa-${item.icon} mr-2`}></i>
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;