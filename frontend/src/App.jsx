import React, { useState, useEffect } from 'react';
import { LayoutGrid, Package, Users, ShoppingCart, Plus, Menu, X, CheckCircle, AlertCircle } from 'lucide-react';
import './App.css';

// Components
import Dashboard from './components/Dashboard';
import ProductList from './components/ProductList';
import CustomerList from './components/CustomerList';
import OrderList from './components/OrderList';
import OrderCreate from './components/OrderCreate';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  // Global notification helper
  const notify = (message, type = 'success') => {
    setNotification({ message, type });
  };

  // Auto-dismiss notifications after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Helper to determine the view title
  const getViewTitle = () => {
    switch (activeView) {
      case 'dashboard':
        return { title: 'Dashboard', subtitle: 'Overview of stock, orders, and metrics' };
      case 'products':
        return { title: 'Products', subtitle: 'Manage inventory, pricing, and SKUs' };
      case 'customers':
        return { title: 'Customers', subtitle: 'Manage customer profiles and contact info' };
      case 'orders':
        return { title: 'Orders', subtitle: 'View order histories and tracking' };
      case 'create_order':
        return { title: 'Create Order', subtitle: 'Generate a new invoice and allocate inventory' };
      default:
        return { title: 'StockSync', subtitle: 'Inventory System' };
    }
  };

  const { title, subtitle } = getViewTitle();

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard apiBase={API_URL} notify={notify} onViewChange={setActiveView} />;
      case 'products':
        return <ProductList apiBase={API_URL} notify={notify} />;
      case 'customers':
        return <CustomerList apiBase={API_URL} notify={notify} />;
      case 'orders':
        return <OrderList apiBase={API_URL} notify={notify} onViewChange={setActiveView} />;
      case 'create_order':
        return <OrderCreate apiBase={API_URL} notify={notify} onViewChange={setActiveView} />;
      default:
        return <Dashboard apiBase={API_URL} notify={notify} onViewChange={setActiveView} />;
    }
  };

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {notification && (
        <div className={`notification-banner ${notification.type}`}>
          <div className="notification-content">
            {notification.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span>{notification.message}</span>
          </div>
          <button className="notification-close" onClick={() => setNotification(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="logo-container">
          <span className="logo-icon">📦</span>
          <span className="logo-text">StockSync</span>
          <button 
            className="menu-toggle" 
            style={{ marginLeft: 'auto', display: isSidebarOpen ? 'block' : 'none' }}
            onClick={toggleSidebar}
          >
            <X size={20} />
          </button>
        </div>

        <ul className="nav-links">
          <li>
            <button 
              className={`nav-item-btn ${activeView === 'dashboard' ? 'active' : ''}`}
              onClick={() => { setActiveView('dashboard'); setIsSidebarOpen(false); }}
            >
              <LayoutGrid size={18} />
              <span>Dashboard</span>
            </button>
          </li>
          <li>
            <button 
              className={`nav-item-btn ${activeView === 'products' ? 'active' : ''}`}
              onClick={() => { setActiveView('products'); setIsSidebarOpen(false); }}
            >
              <Package size={18} />
              <span>Products</span>
            </button>
          </li>
          <li>
            <button 
              className={`nav-item-btn ${activeView === 'customers' ? 'active' : ''}`}
              onClick={() => { setActiveView('customers'); setIsSidebarOpen(false); }}
            >
              <Users size={18} />
              <span>Customers</span>
            </button>
          </li>
          <li>
            <button 
              className={`nav-item-btn ${activeView === 'orders' || activeView === 'create_order' ? 'active' : ''}`}
              onClick={() => { setActiveView('orders'); setIsSidebarOpen(false); }}
            >
              <ShoppingCart size={18} />
              <span>Orders</span>
            </button>
          </li>
        </ul>

        <div style={{ marginTop: 'auto', padding: '0 0.5rem' }}>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%', borderRadius: 'var(--radius-md)' }}
            onClick={() => { setActiveView('create_order'); setIsSidebarOpen(false); }}
          >
            <Plus size={16} />
            <span>New Order</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="main-header">
          <div className="header-title-section">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <button className="menu-toggle" onClick={toggleSidebar}>
            <Menu size={24} />
          </button>
        </header>

        {/* Dynamic View Component */}
        <div className="animate-fade-in">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

export default App;
