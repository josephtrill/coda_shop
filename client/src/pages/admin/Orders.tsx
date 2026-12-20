import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Search } from 'lucide-react';
import { adminApi, CHANNEL_LABEL, errorText, money, shortDate, type AdminOrder, type OrderFilter } from '../../api/coda';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, PageHead, Pill } from '../../components/ui';
import type { AdminOutlet } from '../../components/AdminLayout';

const FILTERS: [OrderFilter, string][] = [['all', 'All'], ['to_fulfill', 'To fulfill'], ['pending', 'Pending payment'], ['fulfilled', 'Fulfilled']];

export default function Orders() {
  const { refreshCounts } = useOutletContext<AdminOutlet>();
  const toast = useToast();
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminApi.orders(filter).then((o) => { setOrders(o); setError(null); }).catch((e) => setError(errorText(e)));
  }, [filter]);
  useEffect(load, [load]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter((o) => !term || `${o.number} ${o.customer} ${o.email}`.toLowerCase().includes(term));
  }, [orders, q]);
  const selected = shown.find((o) => o.id === selectedId) ?? shown[0];

  const fulfill = async (o: AdminOrder) => {
    setBusy(true);
    try {
      await adminApi.fulfill(o.id);
      toast(`${o.number} marked as fulfilled`);
      load();
      refreshCounts();
    } catch (e) {
      toast(errorText(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead eyebrow="Orders" title="Every order, on beat." sub="Track, fulfill and follow up on orders from your listeners." />
      <ErrorNote text={error} />
      <div className="row-2">
        <div className="card card-flush wide">
          <div className="toolbar">
            <div className="tabs" style={{ flex: 1 }}>
              {FILTERS.map(([id, label]) => (
                <button key={id} className="tab" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
              ))}
            </div>
            <label className="search"><Search size={14} aria-hidden /><span className="sr-only">Search orders</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order # or customer" /></label>
          </div>
          {shown.length === 0 ? (
            <div className="empty">No orders match. Try another filter or search.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Channel</th><th>Payment</th><th>Fulfillment</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {shown.map((o) => (
                    <tr key={o.id} className={`clickable ${selected?.id === o.id ? 'selected' : ''}`} onClick={() => setSelectedId(o.id)}
                      tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSelectedId(o.id)} aria-selected={selected?.id === o.id}>
                      <td>{o.number}</td><td>{o.customer}</td><td className="muted">{shortDate(o.date)}</td>
                      <td className="muted">{CHANNEL_LABEL[o.channel]}</td><td><Pill value={o.payment} /></td>
                      <td><Pill value={o.fulfillment} /></td><td className="num">{money(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
          <div className="card narrow" style={{ position: 'sticky', top: 16 }}>
            <div className="card-title"><span style={{ fontSize: 17 }}>Order {selected.number}</span><Pill value={selected.payment} /></div>
            <div className="muted" style={{ fontSize: 13 }}>{shortDate(selected.date)}, {CHANNEL_LABEL[selected.channel]}</div>
            <div className="nav-label" style={{ padding: '20px 0 4px' }}>ITEMS</div>
            {selected.items.map((it) => (
              <div key={it.name} className="list-row" style={{ justifyContent: 'space-between' }}>
                <span>{it.name}<small className="muted" style={{ display: 'block' }}>{it.format}</small></span>
                <span className="muted">× {it.qty}</span>
              </div>
            ))}
            <div className="total-row" style={{ marginTop: 12, fontSize: 15 }}><span>Total</span><span>{money(selected.total)}</span></div>
            <div className="nav-label" style={{ padding: '16px 0 4px' }}>CUSTOMER</div>
            <div>{selected.customer}</div>
            <a href={`mailto:${selected.email}`} style={{ fontSize: 13 }}>{selected.email}</a>
            <div style={{ marginTop: 20 }}>
              {selected.fulfillment === 'unfulfilled' && selected.payment === 'paid' ? (
                <button className="btn btn-primary btn-block" disabled={busy} onClick={() => fulfill(selected)}>Mark as fulfilled</button>
              ) : (
                <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                  {selected.fulfillment === 'fulfilled' ? 'This order has shipped.' : 'Waiting for payment before it can ship.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
