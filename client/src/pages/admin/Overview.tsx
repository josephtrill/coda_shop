import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download } from 'lucide-react';
import { adminApi, changeLabel, errorText, money, shortDate, type AdminOrder, type Stats } from '../../api/coda';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, PageHead, Pill } from '../../components/ui';
import { BestSellers, ChannelBreakdown, RevenueChart } from '../../components/charts';

export default function Overview() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [lowStock, setLowStock] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([adminApi.stats('7d'), adminApi.orders('all'), adminApi.products()])
      .then(([s, o, p]) => { setStats(s); setOrders(o); setLowStock(p.filter((x) => x.lowStock).length); })
      .catch((e) => setError(errorText(e)));
  }, []);

  const exportCsv = () => {
    const rows = [['Order', 'Customer', 'Email', 'Date', 'Channel', 'Payment', 'Fulfillment', 'Total']]
      .concat(orders.map((o) => [o.number, o.customer, o.email, o.date, o.channel, o.payment, o.fulfillment, o.total.toFixed(2)]));
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'coda-orders.csv' });
    a.click();
    URL.revokeObjectURL(url);
    toast(`Exported ${orders.length} orders`);
  };

  const strongest = stats?.daily.reduce((a, b) => (b.revenue > a.revenue ? b : a));
  const first = user?.name.split(' ')[0];

  return (
    <>
      <PageHead eyebrow="Your store at a glance" title="Your store, in tune." sub={`Welcome back${first ? `, ${first}` : ''}. Here’s the last 7 days.`}>
        <button className="btn btn-primary" onClick={exportCsv} disabled={!orders.length}><Download size={16} aria-hidden />Export orders</button>
      </PageHead>
      <ErrorNote text={error} />

      {stats && (
        <>
          <div className="grid-kpi">
            <Link to="/admin/analytics" className="card card-hi" style={{ color: 'inherit', textDecoration: 'none' }}>
              <div className="kpi-label" style={{ display: 'flex', justifyContent: 'space-between' }}>Total revenue <ArrowUpRight size={16} color="var(--accent)" aria-hidden /></div>
              <div className="kpi-value">{money(stats.revenue)}</div>
              <div className="kpi-change"><b>{changeLabel(stats.revenueChange)}</b> vs. previous 7 days</div>
            </Link>
            <div className="card"><div className="kpi-label">Orders</div><div className="kpi-value">{stats.orders.toLocaleString()}</div>
              <div className="kpi-change"><b>{changeLabel(stats.ordersChange)}</b> vs. previous 7 days</div></div>
            <div className="card"><div className="kpi-label">Average order value</div><div className="kpi-value">{money(stats.averageOrderValue)}</div>
              <div className="kpi-change">Per order, last 7 days</div></div>
            <Link to="/admin/orders" className="card" style={{ color: 'inherit', textDecoration: 'none' }}>
              <div className="kpi-label">To fulfill</div><div className="kpi-value">{stats.toFulfill}</div>
              <div className="kpi-change">Paid orders waiting to ship</div></Link>
          </div>

          <div className="row-2">
            <div className="card wide">
              <div className="card-title"><span>Revenue overview</span>
                <span className="legend"><span><i />This week</span><span><i className="last" />Last week</span></span></div>
              <div style={{ fontSize: 26, margin: '6px 0 16px' }}>{money(stats.revenue)} <span style={{ fontSize: 12, color: 'var(--accent)' }}>{changeLabel(stats.revenueChange)} this week</span></div>
              <RevenueChart stats={stats} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 12 }}>
                <span className="muted">{strongest && strongest.revenue > 0 ? `Your strongest day was ${new Date(strongest.day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })}.` : ''}</span>
                <Link to="/admin/analytics">View report</Link>
              </div>
            </div>
            <div className="card narrow">
              <div className="card-title">Sales by channel</div>
              <p className="muted" style={{ margin: 0, fontSize: 12 }}>Where your listeners shop.</p>
              <ChannelBreakdown stats={stats} />
            </div>
          </div>

          <div className="row-2">
            <div className="card card-flush wide">
              <div className="toolbar" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontSize: 15 }}>Recent orders {stats.toFulfill > 0 && <span className="pill pill-warn" style={{ marginLeft: 8 }}>{stats.toFulfill} to fulfill</span>}</span>
                <Link to="/admin/orders" style={{ fontSize: 12 }}>View all orders</Link>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Total</th></tr></thead>
                  <tbody>
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.id}><td>{o.number}</td><td>{o.customer}</td><td className="muted">{shortDate(o.date)}</td>
                        <td><Pill value={o.payment} /></td><td className="num">{money(o.total)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card narrow">
              <div className="card-title"><span>Best sellers</span><span className="muted" style={{ fontSize: 11 }}>This week</span></div>
              <BestSellers stats={stats} />
              {lowStock > 0 && (
                <div style={{ borderTop: '1px solid var(--line)', marginTop: 10, paddingTop: 14, fontSize: 13 }}>
                  <div style={{ color: 'var(--accent)' }}>Keep the music going.</div>
                  <p className="muted" style={{ margin: '4px 0 8px', fontSize: 12 }}>{lowStock} product{lowStock > 1 ? 's are' : ' is'} running low on stock.</p>
                  <Link to="/admin/products" style={{ color: 'var(--text)' }}>Review inventory</Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
