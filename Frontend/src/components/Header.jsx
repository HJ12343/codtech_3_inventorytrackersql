import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Database, LogOut, User, Plus, LayoutDashboard } from 'lucide-react';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="app-header">
      <div className="container header-content">
        <Link to="/" className="logo">
          <Database size={22} className="text-primary" style={{ color: 'var(--primary)' }} />
          <span>StockFlow</span>
        </Link>
        <nav className="nav-links">
          {user ? (
            <>
              <Link 
                to="/" 
                className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
              >
                <LayoutDashboard size={16} />
                Dashboard
              </Link>
              <Link to="/add-item" className="btn btn-primary btn-sm">
                <Plus size={16} />
                Add Item
              </Link>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginLeft: '8px' }}>
                <User size={16} />
                <span>{user.username}</span>
              </div>
              <button onClick={handleLogout} className="btn btn-text btn-sm" style={{ marginLeft: '4px' }}>
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
