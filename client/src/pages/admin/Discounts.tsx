import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi, errorText, money, type Discount } from '../../api/coda';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, Modal, PageHead, Pill } from '../../components/ui';

export default function Discounts() {
  const toast = useToast();
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Discount | 'new' | null>(null);
  const [removing, setRemoving] = useState<Discount | null>(null);

  const load = useCallback(() => {
    adminApi.discounts().then(setDiscounts).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);

  const toggle = async (d: Discount) => {
    try {
      await adminApi.setDiscount(d.id, !d.active);
      toast(`${d.code} ${d.active ? 'paused' : 'activated'}`);
      load();
    } catch (e) {
      toast(errorText(e), 'error');
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await adminApi.removeDiscount(removing.id);
      toast(`${removing.code} deleted`);
      setRemoving(null);
      load();
    } catch (e) {
      toast(errorText(e), 'error');
      setRemoving(null);
    }
  };

  return (
    <>
      <PageHead eyebrow="Discounts" title="A little something for your listeners." sub="Codes customers can enter at checkout.">
        <button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} aria-hidden />Create discount</button>
      </PageHead>
      <ErrorNote text={error} />
      <div className="card card-flush">
        {discounts.length === 0 ? (
          <div className="empty">No discount codes yet. Create one to reward your listeners.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Discount</th><th>Value</th><th>Used</th><th>Status</th><th /></tr></thead>
              <tbody>
                {discounts.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 600, letterSpacing: '.04em' }}>{d.code}</td>
                    <td className="muted">{d.description}</td>
                    <td>{d.percentOff ? `${d.percentOff}% off` : `${money(d.amountOff ?? 0)} off`}</td>
                    <td>{d.uses}</td>
                    <td><Pill value={d.active ? 'active' : 'paused'} /></td>
                    <td className="num">
                      <span style={{ display: 'inline-flex', gap: 8 }}>
                        <button className="btn btn-small" onClick={() => setEditing(d)}><Pencil size={14} aria-hidden />Edit</button>
                        <button className="btn btn-small" onClick={() => toggle(d)}>{d.active ? 'Pause' : 'Activate'}</button>
                        <button className="btn btn-small" onClick={() => setRemoving(d)} aria-label={`Delete ${d.code}`} title="Delete"><Trash2 size={14} aria-hidden /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editing && (
        <DiscountForm
          discount={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(wasNew, code) => {
            setEditing(null);
            load();
            toast(wasNew ? `${code} created` : `${code} updated`);
          }}
        />
      )}
      {removing && (
        <Modal title={`Delete ${removing.code}?`} sub="Shoppers will no longer be able to use this code at checkout. Past orders keep their history." onClose={() => setRemoving(null)}>
          <div className="modal-actions">
            <button className="btn" onClick={() => setRemoving(null)}>Keep discount</button>
            <button className="btn btn-primary" onClick={confirmRemove}>Delete discount</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function DiscountForm({ discount, onClose, onSaved }: {
  discount: Discount | null;
  onClose: () => void;
  onSaved: (wasNew: boolean, code: string) => void;
}) {
  const [code, setCode] = useState(discount?.code ?? '');
  const [description, setDescription] = useState(discount?.description ?? '');
  const [type, setType] = useState<'percent' | 'amount'>(discount && discount.percentOff === null ? 'amount' : 'percent');
  const [value, setValue] = useState(
    discount ? String(discount.percentOff ?? discount.amountOff ?? '') : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(value);
    if (!/^[A-Z0-9]{3,20}$/.test(code)) return setError('Use 3–20 letters or numbers for the code.');
    if (!description.trim()) return setError('Describe the discount, e.g. “10% off any order”.');
    if (!value || !Number.isFinite(n) || n <= 0 || (type === 'percent' && (n > 100 || !Number.isInteger(n)))) {
      return setError(type === 'percent' ? 'Enter a whole percent from 1 to 100.' : 'Enter an amount, like 5.');
    }
    setBusy(true);
    const payload = {
      code,
      description: description.trim(),
      ...(type === 'percent' ? { percentOff: n } : { amountOffCents: Math.round(n * 100) }),
    };
    try {
      if (discount) await adminApi.updateDiscount(discount.id, payload);
      else await adminApi.createDiscount(payload);
      onSaved(!discount, code);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={discount ? 'Edit discount' : 'Create discount'}
      sub={discount ? 'Changes apply to future checkouts right away.' : 'Active right away. You can pause it any time.'}
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate>
        <label className="field">Code<input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ''))} placeholder="e.g. SPRING15" autoFocus /></label>
        <label className="field">Discount<input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. 10% off any order" /></label>
        <div style={{ display: 'flex', gap: 12 }}>
          <label className="field" style={{ flex: 1 }}>Type
            <select className="input" value={type} onChange={(e) => setType(e.target.value as 'percent' | 'amount')}>
              <option value="percent">Percent off</option><option value="amount">Amount off (PHP)</option>
            </select>
          </label>
          <label className="field" style={{ flex: 1 }}>{type === 'percent' ? 'Value (%)' : 'Value (₱)'}
            <input className="input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></label>
        </div>
        <ErrorNote text={error} />
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : discount ? 'Save changes' : 'Create discount'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
