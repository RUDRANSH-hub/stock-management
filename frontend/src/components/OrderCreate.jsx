import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowLeft, ShoppingCart, Info, AlertCircle, ShoppingBag } from 'lucide-react';

function OrderCreate({ apiBase, notify, onViewChange }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Order Form states
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([
    { product_id: '', quantity: 1, availableStock: 0, price: 0, error: '' }
  ]);
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [custRes, prodRes] = await Promise.all([
          fetch(`${apiBase}/customers`),
          fetch(`${apiBase}/products`)
        ]);

        if (!custRes.ok || !prodRes.ok) throw new Error('Could not retrieve data from server');

        const [custData, prodData] = await Promise.all([
          custRes.json(),
          prodRes.json()
        ]);

        setCustomers(custData);
        setProducts(prodData);
      } catch (err) {
        console.error(err);
        notify('Failed to load customers/products metadata.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Handler for product select
  const handleProductChange = (index, productId) => {
    const updatedItems = [...orderItems];
    const item = updatedItems[index];
    item.product_id = productId;
    
    if (productId === '') {
      item.availableStock = 0;
      item.price = 0;
      item.error = '';
    } else {
      const selectedProduct = products.find(p => p.id === parseInt(productId));
      if (selectedProduct) {
        item.availableStock = selectedProduct.quantity;
        item.price = selectedProduct.price;
        // Verify current quantity against stock
        if (item.quantity > selectedProduct.quantity) {
          item.error = `Insufficient stock! Only ${selectedProduct.quantity} available.`;
        } else {
          item.error = '';
        }
      }
    }
    
    setOrderItems(updatedItems);
  };

  // Handler for quantity change
  const handleQuantityChange = (index, quantityStr) => {
    const updatedItems = [...orderItems];
    const item = updatedItems[index];
    const qty = parseInt(quantityStr);
    
    item.quantity = isNaN(qty) ? '' : qty;
    
    if (item.product_id !== '') {
      const selectedProduct = products.find(p => p.id === parseInt(item.product_id));
      if (selectedProduct) {
        if (qty <= 0) {
          item.error = 'Quantity must be at least 1';
        } else if (qty > selectedProduct.quantity) {
          item.error = `Insufficient stock! Only ${selectedProduct.quantity} available.`;
        } else {
          item.error = '';
        }
      }
    }
    
    setOrderItems(updatedItems);
  };

  const addLineItem = () => {
    setOrderItems([
      ...orderItems,
      { product_id: '', quantity: 1, availableStock: 0, price: 0, error: '' }
    ]);
  };

  const removeLineItem = (index) => {
    if (orderItems.length === 1) {
      notify('An order must contain at least 1 item.', 'error');
      return;
    }
    const updatedItems = orderItems.filter((_, idx) => idx !== index);
    setOrderItems(updatedItems);
  };

  // Calculate dynamic grand total
  const calculateTotal = () => {
    return orderItems.reduce((sum, item) => {
      if (item.product_id !== '' && typeof item.quantity === 'number') {
        return sum + (item.price * item.quantity);
      }
      return sum;
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedCustomerId) {
      notify('Please select a customer.', 'error');
      return;
    }

    // Validate all line items
    let hasErrors = false;
    const formattedItems = [];
    const chosenProductIds = new Set();

    for (let i = 0; i < orderItems.length; i++) {
      const item = orderItems[i];
      if (!item.product_id) {
        notify(`Please select a product for item line ${i + 1}.`, 'error');
        hasErrors = true;
        break;
      }

      if (chosenProductIds.has(item.product_id)) {
        notify(`Duplicate product selected in line ${i + 1}. Please combine quantities.`, 'error');
        hasErrors = true;
        break;
      }
      chosenProductIds.add(item.product_id);

      if (typeof item.quantity !== 'number' || item.quantity <= 0) {
        notify(`Invalid quantity in line ${i + 1}.`, 'error');
        hasErrors = true;
        break;
      }

      if (item.error) {
        notify(`Resolve stock error in line ${i + 1}: ${item.error}`, 'error');
        hasErrors = true;
        break;
      }

      formattedItems.push({
        product_id: parseInt(item.product_id),
        quantity: item.quantity
      });
    }

    if (hasErrors) return;

    setSubmitLoading(true);
    const payload = {
      customer_id: parseInt(selectedCustomerId),
      items: formattedItems
    };

    try {
      const res = await fetch(`${apiBase}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.detail || 'Could not place order');
      }

      notify(`Order placed successfully! Transaction completed.`, 'success');
      onViewChange('orders');
    } catch (err) {
      console.error(err);
      notify(err.message, 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
        <div className="animate-glow" style={{ color: 'var(--text-secondary)' }}>Loading catalog metadata...</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Back button */}
      <div>
        <button className="btn btn-secondary" onClick={() => onViewChange('orders')} style={{ padding: '0.5rem 1rem' }}>
          <ArrowLeft size={16} />
          <span>Back to Orders</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }} className="dashboard-split">
        {/* Creation Form */}
        <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: '2rem' }}>
          <h3 className="section-title" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={20} style={{ color: 'var(--accent-indigo)' }} />
            <span>Order Line Items</span>
          </h3>

          {/* Customer Dropdown */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label">Client *</label>
            {customers.length === 0 ? (
              <div className="badge badge-danger" style={{ display: 'flex', padding: '0.75rem', gap: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
                <AlertCircle size={16} />
                <span>No customers registered yet. Please add a customer profile first.</span>
              </div>
            ) : (
              <select 
                className="form-select"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                required
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                ))}
              </select>
            )}
          </div>

          {/* Line Items List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            <span className="form-label" style={{ margin: 0 }}>Products list</span>
            
            {orderItems.map((item, index) => (
              <div 
                key={index} 
                className="animate-fade-in" 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: '0.5rem', 
                  padding: '1.25rem', 
                  backgroundColor: 'var(--bg-secondary)', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: 'var(--radius-md)' 
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                  {/* Product selection */}
                  <div style={{ flex: 2, minWidth: '200px' }}>
                    <select
                      className="form-select"
                      value={item.product_id}
                      onChange={(e) => handleProductChange(index, e.target.value)}
                      required
                    >
                      <option value="">-- Select Product --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id} disabled={p.quantity === 0}>
                          {p.name} (SKU: {p.sku}) - ${p.price.toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quantity Input */}
                  <div style={{ width: '90px' }}>
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      className="form-input"
                      value={item.quantity}
                      onChange={(e) => handleQuantityChange(index, e.target.value)}
                      required
                    />
                  </div>

                  {/* Pricing Info */}
                  <div style={{ flex: 1, minWidth: '100px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {item.product_id !== '' && (
                      <div>
                        <div>Unit: ${item.price.toFixed(2)}</div>
                        <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                          Sub: ${(item.price * (typeof item.quantity === 'number' ? item.quantity : 0)).toFixed(2)}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Delete Item */}
                  <div>
                    <button 
                      type="button" 
                      className="btn btn-danger" 
                      style={{ padding: '0.6rem', borderRadius: 'var(--radius-sm)' }}
                      onClick={() => removeLineItem(index)}
                      title="Remove Item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Stock / Error Indicators */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  {item.product_id !== '' && (
                    <span style={{ color: item.availableStock <= 5 ? 'var(--color-warning)' : 'var(--color-success)' }}>
                      Available stock: {item.availableStock} units
                    </span>
                  )}
                  {item.error && (
                    <span style={{ color: 'var(--color-danger)', fontWeight: '600', marginLeft: 'auto' }}>
                      {item.error}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add Line Item Button */}
          <div style={{ marginBottom: '1.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={addLineItem} style={{ width: '100%' }}>
              <Plus size={16} />
              <span>Add Another Item</span>
            </button>
          </div>
        </form>

        {/* Invoice Summary Card */}
        <div className="glass-panel" style={{ padding: '2rem', height: 'fit-content', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 className="section-title">Checkout Invoice</h3>
          
          <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {orderItems.map((item, idx) => {
              const selectedProduct = products.find(p => p.id === parseInt(item.product_id));
              if (!selectedProduct || !item.quantity) return null;
              return (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <span>{selectedProduct.name} (x{item.quantity})</span>
                  <span>${(selectedProduct.price * item.quantity).toFixed(2)}</span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem' }}>Order Total:</strong>
            <strong style={{ fontSize: '1.65rem', color: 'var(--accent-teal)' }}>
              ${calculateTotal().toFixed(2)}
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.75rem', backgroundColor: 'rgba(99, 102, 241, 0.08)', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            <Info size={14} style={{ color: 'var(--accent-indigo)', flexShrink: 0, marginTop: '0.1rem' }} />
            <span>Stock reductions are completed immediately inside a database transaction block once the checkout succeeds.</span>
          </div>

          <button 
            type="button" 
            className="btn btn-primary animate-glow" 
            style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.75rem' }}
            onClick={handleSubmit}
            disabled={submitLoading || customers.length === 0}
          >
            <ShoppingCart size={18} />
            <span>{submitLoading ? 'Checking Out...' : 'Complete Checkout'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderCreate;
