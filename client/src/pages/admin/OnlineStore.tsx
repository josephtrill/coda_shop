import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { adminApi, errorText, type Store } from '../../api/coda';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, PageHead, Pill } from '../../components/ui';
import type { AdminOutlet } from '../../components/AdminLayout';

const PAGES = [
  { name: 'Home and catalog', path: '/' },
  { name: 'Sign in and register', path: '/signin' },
  { name: 'My orders', path: '/account' },
];

export default function OnlineStore() {
  const { refreshCounts } = useOutletContext<AdminOutlet>();
  const toast = useToast();
  const [store, setStore] = useState<Store | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.store().then(setStore).catch((e) => setError(errorText(e)));
  }, []);

  const flip = async () => {
    if (!store) return;
    setBusy(true);
    try {
      const next = await adminApi.updateStore({ isOnline: !store.isOnline });
      setStore(next);
      toast(next.isOnline ? 'Store is online' : 'Store is offline');
      refreshCounts();
    } catch (e) {
      toast(errorText(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead eyebrow="Sales channels" title="Your storefront." sub={store ? `What listeners see at ${store.domain}.` : 'Loading…'} />
      <ErrorNote text={error} />
      {store && (
        <>
          <div className="row-2">
            <div className="card narrow">
              <div className="kpi-label">Store status</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '12px 0' }}>
                <span style={{ fontSize: 22 }}>{store.isOnline ? 'Online' : 'Offline'}</span>
                <Pill value={store.isOnline ? 'live' : 'offline'} />
              </div>
              <p className="muted" style={{ marginTop: 0 }}>
                {store.isOnline ? 'Listeners can browse and buy.' : 'Listeners can browse, but checkout is paused.'}
              </p>
              <button className="btn" onClick={flip} disabled={busy}>{store.isOnline ? 'Take store offline' : 'Put store online'}</button>
            </div>
            <div className="card narrow">
              <div className="kpi-label">Domain</div>
              <div style={{ fontSize: 22, margin: '12px 0 16px' }}>{store.domain}</div>
              <Link to="/">View store</Link>
            </div>
          </div>
          <div className="card card-flush">
            <div className="toolbar" style={{ fontSize: 15 }}>Pages</div>
            <table>
              <tbody>
                {PAGES.map((p) => (
                  <tr key={p.path}><td>{p.name}</td><td className="muted">{p.path}</td><td className="num"><Link to={p.path}>Open</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
