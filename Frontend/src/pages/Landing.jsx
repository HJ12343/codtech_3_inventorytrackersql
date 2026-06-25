import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  ArrowRight, 
  Database, 
  Package, 
  AlertTriangle, 
  Trash2, 
  Edit, 
  Search, 
  Plus, 
  Minus, 
  Activity, 
  DollarSign, 
  AlertCircle, 
  Eye, 
  X,
  Layers,
  Sparkles,
  RefreshCw
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const Landing = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updated_desc');

  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [adjustType, setAdjustType] = useState('IN');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustNote, setAdjustNote] = useState('');
  const [adjustError, setAdjustError] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      let queryParams = [];
      if (search) queryParams.push(`search=${encodeURIComponent(search)}`);
      if (category && category !== 'All') queryParams.push(`category=${encodeURIComponent(category)}`);
      if (statusFilter && statusFilter !== 'all') queryParams.push(`status=${encodeURIComponent(statusFilter)}`);
      if (sortBy) queryParams.push(`sortBy=${encodeURIComponent(sortBy)}`);
      
      const queryStr = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';

      const [itemsRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/inventory${queryStr}`),
        axios.get(`${API_URL}/inventory/stats`)
      ]);

      setItems(itemsRes.data.items);
      setStats(statsRes.data);
      setError('');
    } catch (err) {
      console.error('Error fetching inventory data:', err);
      setError('Could not load inventory data. Make sure backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      const delayDebounce = setTimeout(() => {
        fetchData();
      }, 300);
      return () => clearTimeout(delayDebounce);
    }
  }, [token, search, category, statusFilter, sortBy]);

  const handleDeleteItem = async (itemId, itemName) => {
    if (!window.confirm(`Are you sure you want to delete "${itemName}"? This will delete all transaction history.`)) {
      return;
    }
    try {
      await axios.delete(`${API_URL}/inventory/${itemId}`);
      fetchData();
    } catch (err) {
      console.error('Delete item error:', err);
      alert('Failed to delete item: ' + (err.response?.data?.error || err.message));
    }
  };

  const openAdjustModal = (item, type) => {
    setSelectedItem(item);
    setAdjustType(type);
    setAdjustQty('');
    setAdjustNote(type === 'IN' ? 'Restocking shipment' : 'Dispatching stock');
    setAdjustError('');
    setShowAdjustModal(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    
    const qty = parseInt(adjustQty);
    if (isNaN(qty) || qty <= 0) {
      setAdjustError('Please enter a valid positive quantity');
      return;
    }

    setAdjustSubmitting(true);
    setAdjustError('');

    try {
      await axios.post(`${API_URL}/inventory/${selectedItem.id}/stock`, {
        type: adjustType,
        quantity: qty,
        note: adjustNote
      });
      setShowAdjustModal(false);
      fetchData();
    } catch (err) {
      console.error('Stock adjust error:', err);
      setAdjustError(err.response?.data?.error || 'Failed to adjust stock');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const uniqueCategories = stats?.categoryStats?.map(c => c.category) || [];

  const getStatusBadge = (qty, minStock) => {
    if (qty === 0) {
      return <span className="badge badge-error">Out of Stock</span>;
    } else if (qty <= minStock) {
      return <span className="badge badge-warning">Low Stock ({qty})</span>;
    } else {
      return <span className="badge badge-success">In Stock</span>;
    }
  };

  if (!user) {
    return (
      <div className="container" style={{ animation: 'fadeIn 0.6s ease-out' }}>
        <section className="hero">
          <h1 className="hero-title">
            Streamline your inventory. <br />
            <span>Structured in SQL.</span>
          </h1>
          <p className="hero-subtitle">
            A premium dashboard for tracking assets, checking stock levels, logging transactions, and generating analytical graphs. Lightweight, beautiful, and secure.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
            <Link to="/register" className="btn btn-primary">
              Create Free Account <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Login to Demo
            </Link>
          </div>
        </section>

        <section className="marketing-grid">
          <div className="glass-card feature-card">
            <div className="feature-icon-wrapper">
              <Database size={22} />
            </div>
            <h3 className="feature-title">SQLite Integrity</h3>
            <p className="feature-desc">
              Powered by fully relational SQLite database schemas using Prisma ORM. Guarantees transactional safety and data relationship integrity.
            </p>
          </div>

          <div className="glass-card feature-card">
            <div className="feature-icon-wrapper">
              <Package size={22} />
            </div>
            <h3 className="feature-title">Stock Valuation</h3>
            <p className="feature-desc">
              Automatic asset pricing, margin calculations, and real-time total net-worth statements of all logged SKUs inside the system.
            </p>
          </div>

          <div className="glass-card feature-card">
            <div className="feature-icon-wrapper">
              <AlertTriangle size={22} />
            </div>
            <h3 className="feature-title">Low Stock Guards</h3>
            <p className="feature-desc">
              Configurable alert parameters per item. Highlights immediate shortage risks using custom dashboard warnings.
            </p>
          </div>
        </section>

        <section style={{ marginBottom: '80px', textAlign: 'center' }}>
          <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '24px' }}>
            Inside the <span style={{ background: 'linear-gradient(135deg, var(--primary), #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>StockFlow</span> Dashboard
          </h2>
          <div className="glass-card" style={{ padding: '24px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#ef4444' }}></span>
                <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#f59e0b' }}></span>
                <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#10b981' }}></span>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>SQLite Connection Active</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>VALUATION</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--success)' }}>$45,200.00</div>
              </div>
              <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>TOTAL ITEMS</div>
                <div style={{ fontSize: '20px', fontWeight: 700 }}>24 SKUs</div>
              </div>
              <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>LOW STOCK</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--warning)' }}>3 Warnings</div>
              </div>
            </div>
            <div className="table-container">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>M3-MACBOOK-PRO</code></td>
                    <td>MacBook Pro 14" (M3)</td>
                    <td>Electronics</td>
                    <td>14</td>
                    <td><span className="badge badge-success">In Stock</span></td>
                  </tr>
                  <tr>
                    <td><code>IPHONE-15-PRO</code></td>
                    <td>iPhone 15 Pro Max</td>
                    <td>Electronics</td>
                    <td>2</td>
                    <td><span className="badge badge-warning">Low Stock (2)</span></td>
                  </tr>
                  <tr>
                    <td><code>DESK-CHAIR-ERG</code></td>
                    <td>Ergonomic Office Chair</td>
                    <td>Furniture</td>
                    <td>0</td>
                    <td><span className="badge badge-error">Out of Stock</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '32px 24px 80px', animation: 'fadeIn 0.5s ease-out' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 800 }}>Inventory Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Real-time control panel powered by SQLite db
          </p>
        </div>
        <button onClick={fetchData} className="btn btn-secondary btn-sm" title="Refresh Database">
          <RefreshCw size={14} className={loading ? 'spinner' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="metrics-grid">
        <div className="glass-card metric-card">
          <div className="metric-icon blue">
            <Package size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total SKUs</span>
            <span className="metric-value">{stats?.totalItems ?? 0}</span>
          </div>
        </div>

        <div className="glass-card metric-card">
          <div className="metric-icon emerald">
            <DollarSign size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Valuation</span>
            <span className="metric-value">
              ${stats?.totalValue?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}
            </span>
          </div>
        </div>

        <div className="glass-card metric-card">
          <div className="metric-icon amber">
            <AlertTriangle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Low Stock</span>
            <span className="metric-value">{stats?.lowStockCount ?? 0}</span>
          </div>
        </div>

        <div className="glass-card metric-card">
          <div className="metric-icon rose">
            <X size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Out of Stock</span>
            <span className="metric-value">{stats?.outOfStockCount ?? 0}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-layout">
        
        <div className="glass-card dashboard-main-card">
          
          <div className="toolbar">
            <div className="search-input-wrapper">
              <Search className="search-icon" size={16} />
              <input 
                type="text" 
                placeholder="Search name, SKU, details..." 
                className="form-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <select 
                className="form-select" 
                style={{ width: '130px', padding: '8px 12px' }}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="All">All Categories</option>
                {uniqueCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <select 
                className="form-select" 
                style={{ width: '130px', padding: '8px 12px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="ok">Ok Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>

              <select 
                className="form-select" 
                style={{ width: '130px', padding: '8px 12px' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="updated_desc">Latest Active</option>
                <option value="name_asc">Name (A-Z)</option>
                <option value="name_desc">Name (Z-A)</option>
                <option value="quantity_desc">Quantity (High)</option>
                <option value="quantity_asc">Quantity (Low)</option>
                <option value="price_desc">Price (High)</option>
                <option value="price_asc">Price (Low)</option>
              </select>
            </div>
          </div>

          {loading && items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <div className="spinner" style={{ margin: '0 auto 16px' }}></div>
              <p style={{ color: 'var(--text-secondary)' }}>Querying SQLite database...</p>
            </div>
          ) : items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
              <Package size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 600 }}>No items found</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                {search || category !== 'All' || statusFilter !== 'all' ? 'Try adjusting your filters or search.' : 'Add your first inventory item to get started!'}
              </p>
              {!search && category === 'All' && statusFilter === 'all' && (
                <Link to="/add-item" className="btn btn-primary" style={{ marginTop: '16px' }}>
                  Create Item
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>SKU Code</th>
                      <th>Item Name</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Quantity</th>
                      <th>Status</th>
                      <th>Adjust Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td><code>{item.sku}</code></td>
                        <td>
                          <Link to={`/items/${item.id}`} style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'none' }} className="post-link">
                            {item.name}
                          </Link>
                        </td>
                        <td>{item.category}</td>
                        <td>${item.price.toFixed(2)}</td>
                        <td>{item.quantity}</td>
                        <td>{getStatusBadge(item.quantity, item.minStockLevel)}</td>
                        <td>
                          <div className="stock-adjust-cell">
                            <button 
                              onClick={() => openAdjustModal(item, 'IN')} 
                              className="stock-adjust-btn" 
                              title="Restock (+)"
                            >
                              <Plus size={12} />
                            </button>
                            <button 
                              onClick={() => openAdjustModal(item, 'OUT')} 
                              className="stock-adjust-btn" 
                              title="Dispatch (-)"
                              disabled={item.quantity === 0}
                              style={{ opacity: item.quantity === 0 ? 0.3 : 1, cursor: item.quantity === 0 ? 'not-allowed' : 'pointer' }}
                            >
                              <Minus size={12} />
                            </button>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <Link to={`/items/${item.id}`} className="btn btn-secondary btn-sm" style={{ padding: '6px' }} title="View details">
                              <Eye size={12} />
                            </Link>
                            <Link to={`/edit-item/${item.id}`} className="btn btn-secondary btn-sm" style={{ padding: '6px' }} title="Edit metadata">
                              <Edit size={12} />
                            </Link>
                            <button 
                              onClick={() => handleDeleteItem(item.id, item.name)} 
                              className="btn btn-danger btn-sm" 
                              style={{ padding: '6px' }}
                              title="Delete SKU"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)', padding: '4px 8px' }}>
                <span>Showing {items.length} items</span>
                <span>Filtered valuation: ${items.reduce((sum, i) => sum + (i.quantity * i.price), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </>
          )}

          {stats?.categoryStats && stats.categoryStats.length > 0 && (
            <div className="chart-container">
              <h3 className="chart-header">
                <Layers size={16} color="var(--primary)" />
                Stock Value by Category
              </h3>
              <div className="chart-bars-list">
                {stats.categoryStats.map((catStat) => {
                  const maxVal = Math.max(...stats.categoryStats.map(c => c.totalValue), 1);
                  const percentage = (catStat.totalValue / maxVal) * 100;
                  return (
                    <div key={catStat.category} className="chart-bar-row">
                      <span className="chart-bar-label">{catStat.category}</span>
                      <div className="chart-bar-wrapper">
                        <div className="chart-bar-fill" style={{ width: `${percentage}%` }}></div>
                      </div>
                      <span className="chart-bar-value">${catStat.totalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        <div className="glass-card activity-card">
          <h3 className="activity-title">
            <Activity size={18} color="var(--primary)" />
            Stock Movements
          </h3>
          {stats?.recentTransactions && stats.recentTransactions.length > 0 ? (
            <div className="activity-list">
              {stats.recentTransactions.map((tx) => (
                <div key={tx.id} className="activity-item">
                  <div className="activity-meta">
                    <span>{new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span>{new Date(tx.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="activity-text">
                    {tx.item.name}
                    <span className={`activity-qty ${tx.type === 'IN' ? 'in' : tx.type === 'OUT' ? 'out' : 'adjust'}`}>
                      {tx.type === 'IN' ? `+${tx.quantity}` : tx.type === 'OUT' ? `-${tx.quantity}` : `adjusted to ${tx.quantity}`}
                    </span>
                  </div>
                  {tx.note && <div className="activity-note">"{tx.note}"</div>}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '24px 0' }}>
              No transactions recorded yet. Adjust stock to see log events.
            </p>
          )}
        </div>

      </div>

      {showAdjustModal && selectedItem && (
        <div className="modal-overlay">
          <div className="glass-card modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>
                {adjustType === 'IN' ? 'Restock Stock' : 'Dispatch Stock'}
              </h3>
              <button onClick={() => setShowAdjustModal(false)} className="btn btn-text" style={{ padding: '4px' }}>
                <X size={18} />
              </button>
            </div>
            
            <div style={{ marginBottom: '16px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>ITEM</div>
              <div style={{ fontSize: '15px', fontWeight: 600 }}>{selectedItem.name}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>SKU: <code>{selectedItem.sku}</code> | Current Stock: {selectedItem.quantity}</div>
            </div>

            {adjustError && (
              <div className="alert alert-error" style={{ padding: '8px 12px', fontSize: '13px', marginBottom: '16px' }}>
                <AlertCircle size={14} />
                <span>{adjustError}</span>
              </div>
            )}

            <form onSubmit={handleAdjustSubmit}>
              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input 
                  type="number" 
                  min="1" 
                  className="form-input" 
                  required 
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="e.g. 10"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Transaction Note</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Reason for adjustment"
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" onClick={() => setShowAdjustModal(false)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={adjustSubmitting}>
                  {adjustSubmitting ? 'Saving...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Landing;
