import { CHANNEL_LABEL, money, type Stats } from '../api/coda';

const dayLabel = (iso: string, many: boolean) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-US', many ? { month: 'short', day: 'numeric' } : { weekday: 'short' });

export function RevenueChart({ stats, compare = true }: { stats: Stats; compare?: boolean }) {
  const many = stats.daily.length > 10;
  const max = Math.max(1, ...stats.daily.flatMap((d) => (compare ? [d.revenue, d.previous] : [d.revenue])));
  const pct = (v: number) => `${Math.round((v / max) * 100)}%`;
  return (
    <div className="chart" role="img" aria-label={`Daily revenue, highest ${money(max)}`}>
      <div className="chart-axis"><span>{money(max)}</span><span>{money(max / 2)}</span><span>₱0</span></div>
      <div className="chart-cols">
        {stats.daily.map((d, i) => (
          <div key={d.day} className="chart-col" title={`${dayLabel(d.day, true)}: ${money(d.revenue)}`}>
            <div className="chart-bars">
              {compare && <div className="bar bar-last" style={{ height: pct(d.previous) }} />}
              <div className="bar" style={{ height: pct(d.revenue) }} />
            </div>
            <span style={{ visibility: !many || i % 5 === 0 || i === stats.daily.length - 1 ? 'visible' : 'hidden' }}>
              {dayLabel(d.day, many)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const CHANNEL_COLORS = ['#e8a33d', '#9a7a55', '#6b6157'];

export function ChannelBreakdown({ stats }: { stats: Stats }) {
  const total = stats.channels.reduce((s, c) => s + c.revenue, 0);
  if (!total) return <p className="muted">No sales in this period yet.</p>;
  return (
    <>
      <div className="channel-bar">
        {stats.channels.map((c, i) => (
          <span key={c.channel} style={{ width: `${(c.revenue / total) * 100}%`, background: CHANNEL_COLORS[i % 3] }} />
        ))}
      </div>
      {stats.channels.map((c, i) => (
        <div key={c.channel} className="channel-row">
          <span className="dot" style={{ background: CHANNEL_COLORS[i % 3] }} />
          <span style={{ flex: 1, color: 'var(--text-2)' }}>{CHANNEL_LABEL[c.channel]}</span>
          <span>{money(c.revenue)}</span>
          <span className="muted" style={{ width: 38, textAlign: 'right' }}>{Math.round((c.revenue / total) * 100)}%</span>
        </div>
      ))}
    </>
  );
}

export function BestSellers({ stats }: { stats: Stats }) {
  if (!stats.bestSellers.length) return <p className="muted">No sales in this period yet.</p>;
  return (
    <>
      {stats.bestSellers.map((b, i) => (
        <div key={b.name} className="list-row">
          <span style={{ color: 'var(--accent)' }}>{i + 1}</span>
          <span style={{ flex: 1 }}>{b.name}<small className="muted" style={{ display: 'block' }}>{b.format}</small></span>
          <span className="num">{money(b.revenue)}<small className="muted" style={{ display: 'block' }}>{b.sold} sold</small></span>
        </div>
      ))}
    </>
  );
}
