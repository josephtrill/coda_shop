import { useEffect, useState } from 'react';
import { adminApi, changeLabel, errorText, money, type Stats } from '../../api/coda';
import { ErrorNote, PageHead } from '../../components/ui';
import { BestSellers, ChannelBreakdown, RevenueChart } from '../../components/charts';

export default function Analytics() {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi.stats(range).then((s) => { setStats(s); setError(null); }).catch((e) => setError(errorText(e)));
  }, [range]);

  const label = range === '7d' ? 'previous 7 days' : 'previous 30 days';

  return (
    <>
      <PageHead eyebrow="Analytics" title="How your store sounds." sub="Revenue and orders over time. Refunded orders are left out.">
        <div className="tabs">
          <button className="tab" aria-pressed={range === '7d'} onClick={() => setRange('7d')}>Last 7 days</button>
          <button className="tab" aria-pressed={range === '30d'} onClick={() => setRange('30d')}>Last 30 days</button>
        </div>
      </PageHead>
      <ErrorNote text={error} />
      {stats && (
        <>
          <div className="grid-kpi">
            <div className="card"><div className="kpi-label">Revenue</div><div className="kpi-value">{money(stats.revenue)}</div>
              <div className="kpi-change"><b>{changeLabel(stats.revenueChange)}</b> vs. {label}</div></div>
            <div className="card"><div className="kpi-label">Orders</div><div className="kpi-value">{stats.orders.toLocaleString()}</div>
              <div className="kpi-change"><b>{changeLabel(stats.ordersChange)}</b> vs. {label}</div></div>
            <div className="card"><div className="kpi-label">Average order value</div><div className="kpi-value">{money(stats.averageOrderValue)}</div>
              <div className="kpi-change">Per order</div></div>
          </div>
          <div className="card">
            <div className="card-title"><span>Daily revenue</span>
              <span className="legend"><span><i />This period</span><span><i className="last" />Previous period</span></span></div>
            <RevenueChart stats={stats} />
          </div>
          <div className="row-2">
            <div className="card narrow"><div className="card-title">Sales by channel</div><ChannelBreakdown stats={stats} /></div>
            <div className="card narrow"><div className="card-title">Best sellers</div><BestSellers stats={stats} /></div>
          </div>
        </>
      )}
    </>
  );
}
