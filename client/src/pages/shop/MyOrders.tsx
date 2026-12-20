import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorText, money, shopApi, shortDate, type MyOrder } from '../../api/coda';
import { useAuth } from '../../context/AuthContext';
import { ErrorNote, Pill } from '../../components/ui';
import ShopHeader from './ShopHeader';

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    shopApi.myOrders().then(setOrders).catch((e) => setError(errorText(e)));
  }, []);

  return (
    <>
      <ShopHeader />
      <div className="shop-wrap" style={{ paddingTop: 40, paddingBottom: 56 }}>
        <h1 className="section-title" style={{ fontSize: 44 }}>Your orders</h1>
        <p className="muted">Signed in as {user?.name}.</p>
        <ErrorNote text={error} />
        <div className="card card-flush" style={{ marginTop: 20 }}>
          {orders && orders.length === 0 ? (
            <div className="empty">No orders yet. <Link to="/#shop">Browse the catalog</Link> to find your first record.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Order</th><th>Date</th><th>Payment</th><th>Shipping</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {(orders ?? []).map((o) => (
                    <tr key={o.id}>
                      <td>{o.number}</td>
                      <td className="muted">{shortDate(o.date)}</td>
                      <td><Pill value={o.payment} /></td>
                      <td><Pill value={o.fulfillment === 'fulfilled' ? 'fulfilled' : 'unfulfilled'} /></td>
                      <td className="num">{money(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
