import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Header from './components/Header.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ItemForm from './pages/ItemForm.jsx';
import ItemDetails from './pages/ItemDetails.jsx';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="bg-blob-container">
          <div className="bg-blob blob-1"></div>
          <div className="bg-blob blob-2"></div>
          <div className="bg-blob blob-3"></div>
        </div>

        <Header />

        <main style={{ minHeight: 'calc(100vh - 80px)' }}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/add-item" element={<ItemForm />} />
            <Route path="/edit-item/:id" element={<ItemForm />} />
            <Route path="/items/:id" element={<ItemDetails />} />
          </Routes>
        </main>
      </Router>
    </AuthProvider>
  );
}

export default App;
