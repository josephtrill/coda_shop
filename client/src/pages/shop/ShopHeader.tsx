import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

interface ShopHeaderProps {
  onCart?: () => void;
  search?: string;
  onSearch?: (value: string) => void;
  onSearchSubmit?: () => void;
}

export default function ShopHeader({ onCart, search = '', onSearch, onSearchSubmit }: ShopHeaderProps) {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  return (
    <header className="shop-header">
      <div className="shop-wrap">
        <Link to="/" style={{ textDecoration: 'none', color: 'var(--text)', marginRight: onSearch ? 0 : 'auto' }}>
          <span className="serif" style={{ fontSize: 30 }}>coda</span>{' '}
          <span style={{ fontSize: 10, letterSpacing: '.14em', color: 'var(--accent)' }}>RECORDS</span>
        </Link>
        {onSearch && (
          <form
            className="shop-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit?.();
            }}
          >
            <input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search products, formats…"
              aria-label="Search products"
            />
            {search && (
              <button type="button" className="shop-search-clear" onClick={() => onSearch('')} aria-label="Clear search">
                <X size={14} aria-hidden />
              </button>
            )}
            <button type="submit" className="shop-search-btn" aria-label="Search">
              <Search size={16} aria-hidden />
            </button>
          </form>
        )}
        <nav aria-label="Shop">
          <a href="/#shop">Shop</a>
          <a href="/#about">About</a>
          {user?.role === 'admin' && <Link to="/admin">Dashboard</Link>}
          {user?.role === 'customer' && <Link to="/account">My orders</Link>}
          {user ? (
            <button onClick={async () => { await logout(); navigate('/'); }}>Sign out</button>
          ) : (
            <Link to="/signin">Sign in</Link>
          )}
        </nav>
        {onCart && (
          <button className="cart-btn" onClick={onCart} aria-label={`Open cart, ${count} items`}>
            <ShoppingBag size={18} aria-hidden /> Cart <span className="cart-count">{count}</span>
          </button>
        )}
      </div>
    </header>
  );
}
