import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminApi, errorText, money, shortDate, type Customer } from '../../api/coda';
import { ErrorNote, PageHead } from '../../components/ui';

export default function Customers() {
  const [q, setQ] = useState('');
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Wait for typing to pause before asking the server.
    const t = setTimeout(() => {
      adminApi.customers(q.trim()).then((c) => { setCustomers(c); setError(null); }).catch((e) => setError(errorText(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const initials = (n: string) => n.split(' ').map((w) => w[0]).join('').slice(0, 2);

  return (
    <>
      <PageHead eyebrow="Customers" title="The people behind the plays." sub="Everyone with a listener account, sorted by total spent." />
      <ErrorNote text={error} />
      <div className="card card-flush">
        <div className="toolbar">
          <label className="search"><Search size={14} aria-hidden /><span className="sr-only">Search customers</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" /></label>
          <span className="muted" style={{ fontSize: 12 }}>{customers ? `${customers.length} customers` : 'Loading…'}</span>
        </div>
        {customers && customers.length === 0 ? (
          <div className="empty">No customers match “{q}”.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Spent</th><th>Last order</th></tr></thead>
              <tbody>
                {(customers ?? []).map((c) => (
                  <tr key={c.id}>
                    <td><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="pill pill-warn" style={{ width: 30, height: 30, padding: 0, display: 'grid', placeItems: 'center', textTransform: 'none' }}>{initials(c.name)}</span>{c.name}</span></td>
                    <td><a href={`mailto:${c.email}`}>{c.email}</a></td>
                    <td>{c.orders}</td>
                    <td>{money(c.spent)}</td>
                    <td className="muted">{c.lastOrder ? shortDate(c.lastOrder) : 'No orders yet'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
