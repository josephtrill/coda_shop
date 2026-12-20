import { useEffect, useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import { adminApi, errorText, type Store } from '../../api/coda';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, PageHead } from '../../components/ui';
import type { AdminOutlet } from '../../components/AdminLayout';

export default function Settings() {
  const { refreshCounts } = useOutletContext<AdminOutlet>();
  const toast = useToast();
  const [form, setForm] = useState<Store | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.store().then(setForm).catch((e) => setError(errorText(e)));
  }, []);

  const set = (key: keyof Store) => (e: { target: { value: string } }) => setForm((f) => (f ? { ...f, [key]: e.target.value } : f));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.storeName.trim() || !form.domain.trim()) return setError('Store name and address are required.');
    if (!/^\S+@\S+\.\S+$/.test(form.contactEmail)) return setError('Enter a valid contact email.');
    setError(null);
    setBusy(true);
    try {
      const saved = await adminApi.updateStore({
        storeName: form.storeName.trim(), domain: form.domain.trim(), contactEmail: form.contactEmail.trim(), accentColor: form.accentColor,
      });
      setForm(saved);
      toast('Changes saved');
      refreshCounts();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead eyebrow="Settings" title="Store settings" sub="Your store’s name, address, contact email and color." />
      {form ? (
        <form className="card" style={{ maxWidth: 640 }} onSubmit={save} noValidate>
          <label className="field" style={{ marginTop: 0 }}>Store name<input className="input" value={form.storeName} onChange={set('storeName')} /></label>
          <label className="field">Store address<input className="input" value={form.domain} onChange={set('domain')} /></label>
          <label className="field">Contact email<input className="input" type="email" value={form.contactEmail} onChange={set('contactEmail')} /></label>
          <label className="field">Accent color
            <span style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}>
              <input type="color" value={form.accentColor} onChange={set('accentColor')} style={{ width: 48, height: 40, border: 0, background: 'none', padding: 0 }} />
              <span className="muted">{form.accentColor.toUpperCase()}, used for buttons in your storefront</span>
            </span>
          </label>
          <ErrorNote text={error} />
          <div className="modal-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
        </form>
      ) : (
        <ErrorNote text={error} />
      )}
    </>
  );
}
