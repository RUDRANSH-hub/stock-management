import React, { useState, useEffect } from 'react';
import { ShoppingCart, Eye, Trash2, X, Plus, Search, Calendar, User, DollarSign, ListOrdered } from 'lucide-react';

function OrderList({ apiBase, notify, onViewChange }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Details Modal states
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/orders`);
      if (!res.ok) throw new Error('Could not retrieve orders list');
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error(err);
      notify('Failed to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const openDetailsModal = (order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedOrder(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Are you sure you want to cancel order #${id}? Cancelling will restore product quantities to stock.`)) {
      return;
    }

    try {
      const res = await fetch(`${apiBase}/orders/${id}`, {
        method: 'DELETE'
      });
      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.detail || 'Could not cancel order');
      }

      notify(`Order #${id} cancelled and stock restored successfully.`, 'success');
      fetchOrders();
    } catch (err) {
      console.error(err);
      notify(err.message, 'error');
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (err) {
      return dateString;
    }
  };

  const filteredOrders = orders.filter(order => {
    const customerName = order.customer?.name || '';
    const orderIdString = order.id.toString();
    return customerName.toLowerCase().includes(search.toLowerCase()) ||
           orderIdString.includes(search);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Search & Actions Bar */}
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search by customer name or order ID..." 
            className="form-input search-input" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" onClick={() => onViewChange('create_order')}>
          <Plus size={16} />
          <span>New Order</span>
        </button>
      </div>

      {/* Orders Table */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        {loading && orders.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center' }} className="animate-glow">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="empty-state">
            <ShoppingCart size={48} className="empty-icon" />
            <h3>No orders found</h3>
            <p>Generate a new order to dispatch stock.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Order Date</th>
                  <th>Total Amount</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span style={{ fontWeight: '700', color: 'var(--text-secondary)' }}>
                        #{order.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600' }}>
                        {order.customer?.name || 'Deleted Customer'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {order.customer?.email}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {formatDate(order.created_at)}
                    </td>
                    <td style={{ fontWeight: '700', color: 'var(--accent-teal)' }}>
                      ${order.total_amount.toFixed(2)}
                    </td>
                    <td>
                      <span className={`badge ${order.status === 'COMPLETED' ? 'badge-success' : 'badge-danger'}`}>
                        {order.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '0.4rem 0.6rem', borderRadius: 'var(--radius-sm)' }}
                          onClick={() => openDetailsModal(order)}
                          title="View Order Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '0.4rem 0.6rem', borderRadius: 'var(--radius-sm)' }}
                          onClick={() => handleDelete(order.id)}
                          title="Cancel / Delete Order"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {isModalOpen && selectedOrder && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ListOrdered size={20} style={{ color: 'var(--accent-indigo)' }} />
                <span>Order details #{selectedOrder.id}</span>
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div>
                <span className="form-label" style={{ marginBottom: '0.25rem' }}>Customer Profile</span>
                <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>{selectedOrder.customer?.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedOrder.customer?.email}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedOrder.customer?.phone || 'No phone number'}</div>
              </div>
              <div>
                <span className="form-label" style={{ marginBottom: '0.25rem' }}>Billing Details</span>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Calendar size={14} /> Date: {formatDate(selectedOrder.created_at)}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem' }}>
                  <DollarSign size={14} /> Total Paid: <strong style={{ color: 'var(--accent-teal)' }}>${selectedOrder.total_amount.toFixed(2)}</strong>
                </div>
                <div style={{ marginTop: '0.5rem' }}>
                  <span className="badge badge-success">{selectedOrder.status}</span>
                </div>
              </div>
            </div>

            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Items Purchased</h4>
            <div className="table-container" style={{ maxHeight: '250px', overflowY: 'auto' }}>
              <table className="custom-table" style={{ fontSize: '0.9rem' }}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: '600' }}>{item.product?.name || 'Deleted Product'}</td>
                      <td><code style={{ fontSize: '0.8rem' }}>{item.product?.sku || '-'}</code></td>
                      <td>{item.quantity}</td>
                      <td>${item.unit_price.toFixed(2)}</td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>
                        ${(item.quantity * item.unit_price).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
              <button type="button" className="btn btn-secondary" onClick={closeModal}>
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderList;
