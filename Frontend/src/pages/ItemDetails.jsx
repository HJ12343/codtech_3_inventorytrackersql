import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Plus, 
  Minus, 
  Calendar, 
  User, 
  AlertCircle, 
  Package, 
  Activity, 
  DollarSign, 
  ShieldCheck,
  Truck
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const ItemDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [adjustType, setAdjustType] = useState('IN');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustNote, setAdjustNote] = useState('');
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustError, setAdjustError] = useState('');

  const fetchItemDetails = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/inventory/${id}`);
      setItem(response.data.item);
      setError('');
    } catch (err) {
      console.error('Error fetching item details:', err);
      setError('Could not load inventory item specifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    fetchItemDetails();
  }, [id, token, navigate]);

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete "${item?.name}"? All transaction logs will be permanently deleted.`)) {
      return;
    }
    try {
      await axios.delete(`${API_URL}/inventory/${id}`);
      navigate('/');
    } catch (err) {
      console.error('Delete item error:', err);
      setError('Failed to delete item: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!item) return;

    const qty = parseInt(adjustQty);
    if (isNaN(qty) || (adjustType !== 'ADJUSTMENT' && qty <= 0) || (adjustType === 'ADJUSTMENT' && qty < 0)) {
      setAdjustError(adjustType === 'ADJUSTMENT' ? 'Quantity must be 0 or greater' : 'Please enter a valid positive quantity');
      return;
    }

    if (adjustType === 'OUT' && item.quantity < qty) {
      setAdjustError(`Cannot dispatch more than current stock level (${item.quantity})`);
      return;
    }

    setAdjustSubmitting(true);
    setAdjustError('');

    try {
      const res = await axios.post(`${API_URL}/inventory/${id}/stock`, {
        type: adjustType,
        quantity: qty,
        note: adjustNote
      });
      
      setItem(prev => ({
        ...prev,
        quantity: res.data.item.quantity,
        transactions: [res.data.transaction, ...(prev.transactions || [])]
      }));

      setAdjustQty('');
      setAdjustNote(adjustType === 'IN' ? 'Restocking shipment' : adjustType === 'OUT' ? 'Dispatching stock' : 'Manual count correction');
    } catch (err) {
      console.error('Adjustment post error:', err);
      setAdjustError(err.response?.data?.error || 'Failed to submit adjustment transaction.');
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const getStatusLabel = (qty, minStock) => {
    if (qty === 0) return { text: 'OUT OF STOCK', className: 'badge-error' };
    if (qty <= minStock) return { text: 'LOW STOCK WARNING', className: 'badge-warning' };
    return { text: 'IN STOCK', className: 'badge-success' };
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifycontent: 'center', minHeight: 'calc(100vh - 200px)' }}>
        <div className="spinner" style={{ marginBottom: '16px' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Querying SQLite database...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="container" style={{ padding: '40px 24px', animation: 'fadeIn 0.5s ease-out' }}>
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <AlertCircle size={40} color="var(--error)" style={{ marginBottom: '16px' }} />
          <h2>Item Not Found</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>{error || 'This inventory item does not exist or you do not have permission to view it.'}</p>
          <Link to="/" className="btn btn-primary" style={{ marginTop: '20px' }}>
            <ArrowLeft size={16} /> Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const status = getStatusLabel(item.quantity, item.minStockLevel);

  return (
    <div className="container" style={{ padding: '32px 24px 80px', animation: 'fadeIn 0.5s ease-out' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '28px', alignItems: 'center' }}>
        <Link to="/" className="nav-link" style={{ fontSize: '15px' }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to={`/edit-item/${item.id}`} className="btn btn-secondary btn-sm">
            <Edit size={14} /> Edit Specifications
          </Link>
          <button onClick={handleDelete} className="btn btn-danger btn-sm">
            <Trash2 size={14} /> Delete SKU
          </button>
        </div>
      </div>

      <div className="item-details-layout">
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          
          <div className="glass-card" style={{ padding: '32px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '24px' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary)', letterSpacing: '1px' }}>SKU: <code>{item.sku}</code></span>
                <h1 style={{ fontSize: '28px', fontWeight: 800, marginTop: '4px' }}>{item.name}</h1>
              </div>
              <span className={`badge ${status.className}`} style={{ padding: '6px 12px', fontSize: '12px' }}>
                {status.text}
              </span>
            </div>

            <div className="details-grid">
              <div className="details-field">
                <span className="details-label">Category</span>
                <span className="details-value">{item.category}</span>
              </div>

              <div className="details-field">
                <span className="details-label">Unit Price</span>
                <span className="details-value">${item.price.toFixed(2)}</span>
              </div>

              <div className="details-field">
                <span className="details-label">Stock Quantity</span>
                <span className="details-value">{item.quantity} units</span>
              </div>

              <div className="details-field">
                <span className="details-label">Total Inventory Valuation</span>
                <span className="details-value" style={{ color: 'var(--success)' }}>
                  ${(item.quantity * item.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="details-field">
                <span className="details-label">Min Warning Alert Threshold</span>
                <span className="details-value">{item.minStockLevel} units</span>
              </div>

              <div className="details-field">
                <span className="details-label">Supplier Partner</span>
                <span className="details-value" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Truck size={14} color="var(--text-secondary)" />
                  {item.supplier || 'N/A'}
                </span>
              </div>
            </div>

            {item.description && (
              <div style={{ marginTop: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                <span className="details-label">Description</span>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '6px', whiteSpace: 'pre-line', lineHeight: '1.6' }}>
                  {item.description}
                </p>
              </div>
            )}

            <div style={{ marginTop: '32px', display: 'flex', gap: '16px', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '16px', fontSize: '12px', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={12} />
                <span>Tracked Since: {new Date(item.createdAt).toLocaleDateString()}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Activity size={12} />
                <span>Last Updated: {new Date(item.updatedAt).toLocaleString()}</span>
              </div>
            </div>

          </div>

          <div className="glass-card" style={{ padding: '28px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="var(--primary)" />
              Stock Operations Adjuster
            </h3>
            
            {adjustError && (
              <div className="alert alert-error" style={{ fontSize: '13px', padding: '8px 12px' }}>
                <AlertCircle size={14} />
                <span>{adjustError}</span>
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'flex-end' }}>
              
              <div className="form-group" style={{ flex: '1 1 120px', marginBottom: 0 }}>
                <label className="form-label">Transaction Type</label>
                <select 
                  className="form-select"
                  value={adjustType}
                  onChange={(e) => {
                    setAdjustType(e.target.value);
                    setAdjustNote(e.target.value === 'IN' ? 'Restocking shipment' : e.target.value === 'OUT' ? 'Dispatching stock' : 'Manual count correction');
                  }}
                >
                  <option value="IN">Intake (+) / Restock</option>
                  <option value="OUT">Dispatch (-) / Outflow</option>
                  <option value="ADJUSTMENT">Override (=) / Adjustment</option>
                </select>
              </div>

              <div className="form-group" style={{ flex: '1 1 100px', marginBottom: 0 }}>
                <label className="form-label">Quantity</label>
                <input 
                  type="number"
                  min={adjustType === 'ADJUSTMENT' ? '0' : '1'}
                  className="form-input"
                  required
                  placeholder={adjustType === 'ADJUSTMENT' ? '0' : '1'}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ flex: '2 1 200px', marginBottom: 0 }}>
                <label className="form-label">Audit Log Reference Note</label>
                <input 
                  type="text"
                  className="form-input"
                  placeholder="e.g. Shipment received"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ padding: '10px 24px', height: '40px' }} disabled={adjustSubmitting}>
                {adjustSubmitting ? 'Posting...' : 'Commit Transaction'}
              </button>

            </form>
          </div>

        </div>

        <div className="glass-card" style={{ padding: '28px', height: 'fit-content' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
            <Activity size={18} color="var(--primary)" />
            SKU Ledger History
          </h3>

          {item.transactions && item.transactions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {item.transactions.map((tx) => (
                <div key={tx.id} style={{ display: 'flex', flexDirection: 'column', borderLeft: '2px solid var(--border-color)', paddingLeft: '14px', fontSize: '13px', position: 'relative' }}>
                  
                  <span style={{ 
                    position: 'absolute', 
                    left: '-5px', 
                    top: '4px', 
                    width: '8px', 
                    height: '8px', 
                    borderRadius: '50%', 
                    backgroundColor: tx.type === 'IN' ? 'var(--success)' : tx.type === 'OUT' ? 'var(--error)' : 'var(--warning)'
                  }}></span>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '11px', marginBottom: '4px' }}>
                    <span>{new Date(tx.createdAt).toLocaleString()}</span>
                  </div>

                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>Transaction ID: #{tx.id}</span>
                    <span className={`badge ${tx.type === 'IN' ? 'badge-success' : tx.type === 'OUT' ? 'badge-error' : 'badge-warning'}`}>
                      {tx.type === 'IN' ? `+${tx.quantity} units` : tx.type === 'OUT' ? `-${tx.quantity} units` : `Set to ${tx.quantity} units`}
                    </span>
                  </div>

                  {tx.note && (
                    <p style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginTop: '4px', fontSize: '12px' }}>
                      "{tx.note}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '24px 0' }}>
              No ledger entries logged for this SKU.
            </p>
          )}
        </div>

      </div>

    </div>
  );
};

export default ItemDetails;
