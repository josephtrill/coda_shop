import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight, ChevronDown, LayoutGrid, LogOut, Package, Settings, ShoppingBag, Store, Tag, TrendingUp, Users,
} from 'lucide-react';
import { adminApi } from '../api/coda';
import { useAuth } from '../context/AuthContext';

export interface AdminOutlet {
  refreshCounts: () => void;
}

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: TrendingUp },
  { to: '/admin/discounts', label: 'Discounts', icon: Tag },
];

const TITLES: Record<string, string> = {
  '/admin': 'Overview', '/admin/orders': 'Orders', '/admin/products': 'Products', '/admin/customers': 'Customers',
  '/admin/analytics': 'Analytics', '/admin/discounts': 'Discounts', '/admin/online-store': 'Online store', '/admin/settings': 'Settings',
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [storeName, setStoreName] = useState('Coda Records');
  const [domain, setDomain] = useState('');
  const [toFulfill, setToFulfill] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const refreshCounts = useCallback(() => {
    adminApi.stats('7d').then((s) => setToFulfill(s.toFulfill)).catch(() => {});
    adminApi.store().then((s) => { setStoreName(s.storeName); setDomain(s.domain); }).catch(() => {});
  }, []);

  useEffect(refreshCounts, [refreshCounts]);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const signOut = async () => {
    await logout();
    navigate('/admin/signin');
  };

  return (
    <div className="admin">
      <aside className="sidebar">
        <Link to="/admin" className="logo"><span className="serif">coda</span><small>COMMERCE</small></Link>

        <div className="store-switch" ref={menuRef}>
          <button className="store-btn" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <Store size={18} color="var(--accent)" aria-hidden />
            <span style={{ flex: 1, minWidth: 0 }}><b>{storeName}</b><span>{domain}</span></span>
            <ChevronDown size={14} aria-hidden />
          </button>
          {menuOpen && (
            <div className="menu" role="menu">
              <Link to="/admin/settings" role="menuitem"><Settings size={16} aria-hidden />Store settings</Link>
              <Link to="/" role="menuitem"><ArrowUpRight size={16} aria-hidden />View store</Link>
              <button role="menuitem" onClick={signOut}><LogOut size={16} aria-hidden />Sign out</button>
            </div>
          )}
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="nav">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} aria-hidden />{label}
              {label === 'Orders' && !!toFulfill && <span className="count" aria-label={`${toFulfill} to fulfill`}>{toFulfill}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="nav-label">SALES CHANNELS</div>
        <nav className="nav">
          <NavLink to="/admin/online-store"><Store size={18} aria-hidden />Online store</NavLink>
        </nav>

        <div className="side-foot">
          <nav className="nav"><NavLink to="/admin/settings"><Settings size={18} aria-hidden />Settings</NavLink></nav>
          <div className="side-user">
            <div><b>{user?.name}</b><span>{user?.isDemo ? 'Demo store owner' : 'Store owner'}</span></div>
            <button className="icon-btn" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="crumbs">Workspace / <b>{TITLES[pathname] ?? 'Overview'}</b></span>
          <Link to="/">View store <ArrowUpRight size={14} color="var(--accent)" aria-hidden /></Link>
        </header>
        {user?.isDemo && (
          <div className="demo-banner">You’re in the demo with sample shoes data. All UI actions work in your browser only and are not saved to the database.</div>
        )}
        <main className="content">
          <Outlet context={{ refreshCounts } satisfies AdminOutlet} />
        </main>
      </div>
    </div>
  );
}
