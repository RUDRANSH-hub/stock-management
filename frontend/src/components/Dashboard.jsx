import React, { useState, useEffect } from 'react';
import { Package, Users, ShoppingCart, AlertTriangle, PlusCircle, ShoppingBag, UserPlus, ArrowRight } from 'lucide-react';

function Dashboard({ apiBase, notify, onViewChange }) {
  const [stats, setStats] = useState({
    total_products: 0,
    total_customers: 0,
    total_orders: 0,
    low_stock_products: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/dashboard/stats`);
      if (!res.ok) {
        throw new Error('Failed to retrieve dashboard analytics');
      }
      const data = await res.json();
      setStats(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Connection to backend API failed.');
      notify('Unable to update dashboard stats.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
        <div className="animate-glow" style={{ color: 'var(--text-secondary)' }}>Loading analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderColor: 'var(--color-danger)' }}>
        <AlertTriangle size={48} style={{ color: 'var(--color-danger)', marginBottom: '1rem' }} />
        <h3 style={{ marginBottom: '0.5rem' }}>Failed to Load Dashboard</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{error}</p>
        <button className="btn btn-secondary" onClick={fetchStats}>Retry</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Metrics Row */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-info">
            <span className="stat-label">Products</span>
            <span className="stat-value">{stats.total_products}</span>
          </div>
          <div className="stat-icon-wrapper indigo">
            <Package size={24} />
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-info">
            <span className="stat-label">Customers</span>
            <span className="stat-value">{stats.total_customers}</span>
          </div>
          <div className="stat-icon-wrapper purple">
            <Users size={24} />
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-info">
            <span className="stat-label">Orders</span>
            <span className="stat-value">{stats.total_orders}</span>
          </div>
          <div className="stat-icon-wrapper teal">
            <ShoppingCart size={24} />
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-info">
            <span className="stat-label">Low Stock</span>
            <span className="stat-value" style={{ color: stats.low_stock_products.length > 0 ? 'var(--color-warning)' : 'inherit' }}>
              {stats.low_stock_products.length}
            </span>
          </div>
          <div className="stat-icon-wrapper warning">
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      {/* Split view */}
      <div className="dashboard-split">
        {/* Low Stock Alerts */}
        <div className="glass-panel dashboard-section">
          <div className="section-title-wrapper">
            <h3 className="section-title">Critical Stock Alerts</h3>
            <span className="badge badge-warning">{stats.low_stock_products.length} Items</span>
          </div>

          {stats.low_stock_products.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <span style={{ fontSize: '2.5rem' }}>✨</span>
              <p style={{ fontWeight: '600', color: 'var(--color-success)' }}>All items are healthy!</p>
              <p style={{ fontSize: '0.85rem' }}>No products have quantities below the warning threshold (5 units).</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Price</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.low_stock_products.map((product) => (
                    <tr key={product.id}>
                      <td style={{ fontWeight: '600' }}>{product.name}</td>
                      <td><code style={{ color: 'var(--accent-indigo)' }}>{product.sku}</code></td>
                      <td>${product.price.toFixed(2)}</td>
                      <td>
                        <span className={`badge ${product.quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                          {product.quantity} left
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="glass-panel dashboard-section" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 className="section-title">Quick Actions</h3>
          
          <button 
            className="btn btn-secondary" 
            style={{ justifyContent: 'space-between', padding: '1rem', borderRadius: 'var(--radius-md)' }}
            onClick={() => onViewChange('create_order')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <ShoppingBag size={18} style={{ color: 'var(--accent-teal)' }} />
              <span style={{ textAlign: 'left' }}>
                <strong>New Purchase Order</strong>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>Deduct stock and bill customer</p>
              </span>
            </span>
            <ArrowRight size={16} />
          </button>

          <button 
            className="btn btn-secondary" 
            style={{ justifyContent: 'space-between', padding: '1rem', borderRadius: 'var(--radius-md)' }}
            onClick={() => onViewChange('products')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <PlusCircle size={18} style={{ color: 'var(--accent-indigo)' }} />
              <span style={{ textAlign: 'left' }}>
                <strong>Add New Product</strong>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>Register SKU and initial stock</p>
              </span>
            </span>
            <ArrowRight size={16} />
          </button>

          <button 
            className="btn btn-secondary" 
            style={{ justifyContent: 'space-between', padding: '1rem', borderRadius: 'var(--radius-md)' }}
            onClick={() => onViewChange('customers')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <UserPlus size={18} style={{ color: 'var(--accent-purple)' }} />
              <span style={{ textAlign: 'left' }}>
                <strong>Register Customer</strong>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>Add profile with unique email</p>
              </span>
            </span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
