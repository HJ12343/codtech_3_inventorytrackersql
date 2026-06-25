import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { ArrowLeft, Save, Plus, AlertCircle, Sparkles } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const ItemForm = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    category: '',
    price: '',
    quantity: '0',
    minStockLevel: '5',
    supplier: '',
    description: ''
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    if (isEdit) {
      const fetchItem = async () => {
        setFetching(true);
        try {
          const response = await axios.get(`${API_URL}/inventory/${id}`);
          const item = response.data.item;
          setFormData({
            sku: item.sku,
            name: item.name,
            category: item.category,
            price: item.price.toString(),
            quantity: item.quantity.toString(),
            minStockLevel: item.minStockLevel.toString(),
            supplier: item.supplier || '',
            description: item.description || ''
          });
        } catch (err) {
          console.error('Failed to load item:', err);
          setError('Could not fetch item details. Make sure backend is running.');
        } finally {
          setFetching(false);
        }
      };
      fetchItem();
    }
  }, [id, isEdit, token, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim() || !formData.sku.trim() || !formData.category.trim()) {
      setError('Name, SKU, and Category are required');
      return;
    }

    const priceNum = parseFloat(formData.price);
    if (isNaN(priceNum) || priceNum < 0) {
      setError('Price must be a valid positive number');
      return;
    }

    const qtyNum = parseInt(formData.quantity);
    if (isNaN(qtyNum) || qtyNum < 0) {
      setError('Quantity must be a non-negative integer');
      return;
    }

    const minStockNum = parseInt(formData.minStockLevel);
    if (isNaN(minStockNum) || minStockNum < 0) {
      setError('Minimum stock level must be a non-negative integer');
      return;
    }

    setLoading(true);

    try {
      if (isEdit) {
        await axios.put(`${API_URL}/inventory/${id}`, {
          name: formData.name,
          sku: formData.sku,
          category: formData.category,
          price: priceNum,
          minStockLevel: minStockNum,
          supplier: formData.supplier,
          description: formData.description
        });
      } else {
        await axios.post(`${API_URL}/inventory`, {
          name: formData.name,
          sku: formData.sku,
          category: formData.category,
          price: priceNum,
          quantity: qtyNum,
          minStockLevel: minStockNum,
          supplier: formData.supplier,
          description: formData.description
        });
      }
      navigate('/');
    } catch (err) {
      console.error('Submit item error:', err);
      setError(err.response?.data?.error || 'Failed to save inventory item');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 200px)' }}>
        <div className="spinner" style={{ marginBottom: '16px' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Retrieving SKU from database...</p>
      </div>
    );
  }

  return (
    <div className="auth-wrapper" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div className="glass-card auth-card" style={{ maxWidth: '600px', width: '100%' }}>
        
        <div style={{ marginBottom: '24px' }}>
          <Link to="/" className="nav-link" style={{ fontSize: '14px', width: 'max-content' }}>
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
        </div>

        <div className="auth-header">
          <h2 className="auth-title">
            {isEdit ? 'Edit SKU Specifications' : 'Intake New Inventory Item'}
          </h2>
          <p className="auth-subtitle">
            {isEdit ? 'Update metadata properties in SQLite' : 'Add new tracked product category'}
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            
            <div className="form-group">
              <label className="form-label">SKU Code (Unique ID)</label>
              <input 
                type="text" 
                name="sku"
                className="form-input"
                value={formData.sku}
                onChange={handleChange}
                placeholder="e.g. MAC-PRO-M3"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Item Name</label>
              <input 
                type="text" 
                name="name"
                className="form-input"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. MacBook Pro M3"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <input 
                type="text" 
                name="category"
                className="form-input"
                value={formData.category}
                onChange={handleChange}
                placeholder="e.g. Electronics, Furniture"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Unit Price ($)</label>
              <input 
                type="number" 
                name="price"
                step="0.01"
                min="0"
                className="form-input"
                value={formData.price}
                onChange={handleChange}
                placeholder="0.00"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Initial Quantity</label>
              <input 
                type="number" 
                name="quantity"
                min="0"
                className="form-input"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="0"
                disabled={isEdit}
                style={{ opacity: isEdit ? 0.6 : 1 }}
                required
              />
              {isEdit && (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                  Adjust quantity using Dashboard (+ / -) actions
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Min Warning Level</label>
              <input 
                type="number" 
                name="minStockLevel"
                min="0"
                className="form-input"
                value={formData.minStockLevel}
                onChange={handleChange}
                placeholder="5"
                required
              />
            </div>

          </div>

          <div className="form-group">
            <label className="form-label">Supplier Information</label>
            <input 
              type="text" 
              name="supplier"
              className="form-input"
              value={formData.supplier}
              onChange={handleChange}
              placeholder="e.g. Apple Distribution Inc."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Item Description</label>
            <textarea 
              name="description"
              className="form-textarea"
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide a short description of the item..."
            />
          </div>

          <div style={{ marginTop: '28px' }}>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? (
                <>
                  <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
                  Saving changes...
                </>
              ) : (
                <>
                  <Save size={16} />
                  {isEdit ? 'Update Specifications' : 'Track New SKU'}
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default ItemForm;
