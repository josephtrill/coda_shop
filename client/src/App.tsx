import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './context/AuthContext';
import Storefront from './pages/shop/Storefront';
import MyOrders from './pages/shop/MyOrders';
import AuthPage from './pages/AuthPage';
import AdminLayout from './components/AdminLayout';
import Overview from './pages/admin/Overview';
import Orders from './pages/admin/Orders';
import Products from './pages/admin/Products';
import Customers from './pages/admin/Customers';
import Analytics from './pages/admin/Analytics';
import Discounts from './pages/admin/Discounts';
import OnlineStore from './pages/admin/OnlineStore';
import Settings from './pages/admin/Settings';

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user || user.role !== 'admin') return <Navigate to="/admin/signin" replace />;
  return <>{children}</>;
}

function RequireSignedIn({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to="/signin" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Storefront />} />
      <Route path="/signin" element={<AuthPage variant="shop" />} />
      <Route path="/account" element={<RequireSignedIn><MyOrders /></RequireSignedIn>} />
      <Route path="/admin/signin" element={<AuthPage variant="admin" />} />
      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Overview />} />
        <Route path="orders" element={<Orders />} />
        <Route path="products" element={<Products />} />
        <Route path="customers" element={<Customers />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="discounts" element={<Discounts />} />
        <Route path="online-store" element={<OnlineStore />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
