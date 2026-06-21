import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, X, Package, AlertTriangle } from 'lucide-react';

function ProductList({ apiBase, notify }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  
  // Form states
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiBase}/products`);
      if (!res.ok) throw new Error('Could not retrieve products list');
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error(err);
      notify('Failed to load products.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setSku('');
    setPrice('');
    setQuantity('');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setName(product.name);
    setSku(product.sku);
    setPrice(product.price.toString());
    setQuantity(product.quantity.toString());
    setDescription(product.description || '');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // UI Validation
    if (!name.trim() || !sku.trim()) {
      notify('Name and SKU are required.', 'error');
      return;
    }
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      notify('Price must be a number greater than 0.', 'error');
      return;
    }
    const numQty = parseInt(quantity);
    if (isNaN(numQty) || numQty < 0) {
      notify('Stock quantity cannot be negative.', 'error');
      return;
    }

    setSubmitLoading(true);
    const payload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      price: numPrice,
      quantity: numQty,
      description: description.trim() || null
    };

    try {
      let res;
      if (editingProduct) {
        // PUT update
        res = await fetch(`${apiBase}/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // POST create
        res = await fetch(`${apiBase}/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.detail || 'Failed to save product');
      }

      notify(
        editingProduct 
          ? `Product "${payload.name}" updated successfully.` 
          : `Product "${payload.name}" created successfully.`, 
        'success'
      );
      
      closeModal();
      fetchProducts();
    } catch (err) {
      console.error(err);
      notify(err.message, 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete product "${name}"?`)) {
      return;
    }

    try {
      const res = await fetch(`${apiBase}/products/${id}`, {
        method: 'DELETE'
      });
      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.detail || 'Could not delete product');
      }

      notify(`Product "${name}" deleted.`, 'success');
      fetchProducts();
    } catch (err) {
      console.error(err);
      notify(err.message, 'error');
    }
  };

  // Filter products based on search term
  const filteredProducts = products.filter(product => 
    product.name.toLowerCase().includes(search.toLowerCase()) ||
    product.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Search & Actions Bar */}
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search by product name or SKU..." 
            className="form-input search-input" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} />
          <span>Add Product</span>
        </button>
      </div>

      {/* Main Products List Table */}
      <div className="glass-panel" style={{ padding: '1rem' }}>
        {loading && products.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center' }} className="animate-glow">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state">
            <Package size={48} className="empty-icon" />
            <h3>No products found</h3>
            <p>Add products or adjust your search filter.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Price</th>
                  <th>Quantity in Stock</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <code style={{ fontSize: '0.85rem', color: 'var(--accent-indigo)', fontWeight: '600' }}>
                        {product.sku}
                      </code>
                    </td>
                    <td style={{ fontWeight: '600' }}>{product.name}</td>
                    <td>${product.price.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${product.quantity === 0 ? 'badge-danger' : product.quantity <= 5 ? 'badge-warning' : 'badge-success'}`}>
                        {product.quantity} units
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {product.description || '-'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '0.4rem 0.6rem', borderRadius: 'var(--radius-sm)' }}
                          onClick={() => openEditModal(product)}
                          title="Edit Product"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '0.4rem 0.6rem', borderRadius: 'var(--radius-sm)' }}
                          onClick={() => handleDelete(product.id, product.name)}
                          title="Delete Product"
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

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{editingProduct ? 'Modify Product' : 'Add New Product'}</h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Wireless Mouse"
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">SKU Code *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. MOUSE-WL-101"
                  value={sku} 
                  onChange={(e) => setSku(e.target.value)} 
                  disabled={!!editingProduct} // SKU cannot be modified after creation for clean records
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Price ($) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0.01" 
                    className="form-input" 
                    placeholder="29.99"
                    value={price} 
                    onChange={(e) => setPrice(e.target.value)} 
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Initial Stock *</label>
                  <input 
                    type="number" 
                    min="0" 
                    className="form-input" 
                    placeholder="100"
                    value={quantity} 
                    onChange={(e) => setQuantity(e.target.value)} 
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-textarea" 
                  placeholder="Brief description of the product specification..."
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={submitLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>
                  {submitLoading ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductList;
