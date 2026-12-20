import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi, errorText, money, type AdminProduct } from '../../api/coda';
import { assetUrl } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, Modal, PageHead, Pill, ProductImage } from '../../components/ui';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export default function Products() {
  const toast = useToast();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [lowOnly, setLowOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // null = closed, 'new' = add form, a product = edit form
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);
  const [removing, setRemoving] = useState<AdminProduct | null>(null);

  const load = useCallback(() => {
    adminApi.products().then((p) => { setProducts(p); setError(null); }).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(load, [load]);

  const restock = async (p: AdminProduct) => {
    try {
      await adminApi.restock(p.id, 10);
      toast(`Added 10 to ${p.name}`);
      load();
    } catch (e) {
      toast(errorText(e), 'error');
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await adminApi.removeProduct(removing.id);
      toast(`${removing.name} removed from your store`);
      setRemoving(null);
      load();
    } catch (e) {
      toast(errorText(e), 'error');
      setRemoving(null);
    }
  };

  const shown = products.filter((p) => !lowOnly || p.lowStock);
  const lowCount = products.filter((p) => p.lowStock).length;

  return (
    <>
      <PageHead eyebrow="Products" title="Your catalog, in tune." sub="Records, CDs, cassettes and digital releases in your store.">
        <button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} aria-hidden />Add product</button>
      </PageHead>
      <ErrorNote text={error} />
      <div className="card card-flush">
        <div className="toolbar">
          <div className="tabs">
            <button className="tab" aria-pressed={!lowOnly} onClick={() => setLowOnly(false)}>All products ({products.length})</button>
            <button className="tab" aria-pressed={lowOnly} onClick={() => setLowOnly(true)}>Low stock ({lowCount})</button>
          </div>
        </div>
        {shown.length === 0 ? (
          <div className="empty">{lowOnly ? 'Nothing is running low. Nice.' : 'No products yet. Add your first release.'}</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Product</th><th>Format</th><th>Price</th><th>Stock</th><th>Status</th><th>Sold this week</th><th /></tr></thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <ProductImage id={p.id} name={p.name} imageUrl={p.imageUrl} className="thumb" showTitle={false} />{p.name}
                      </span>
                    </td>
                    <td className="muted">{p.format}</td>
                    <td>{money(p.price)}</td>
                    <td>{p.stock === null ? 'Digital' : `${p.stock} left`}</td>
                    <td><Pill value={p.stock === null ? 'digital' : p.stock === 0 ? 'sold out' : p.lowStock ? 'low stock' : 'in stock'} /></td>
                    <td className="muted">{p.soldThisWeek}</td>
                    <td className="num">
                      <span style={{ display: 'inline-flex', gap: 8 }}>
                        <button className="btn btn-small" onClick={() => setEditing(p)}><Pencil size={14} aria-hidden />Edit</button>
                        {p.stock !== null && <button className="btn btn-small" onClick={() => restock(p)}>Restock +10</button>}
                        <button className="btn btn-small" onClick={() => setRemoving(p)} aria-label={`Remove ${p.name}`} title="Remove"><Trash2 size={14} aria-hidden /></button>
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
        <ProductForm
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(wasNew) => { setEditing(null); load(); toast(wasNew ? 'Product added' : 'Changes saved'); }}
        />
      )}

      {removing && (
        <Modal title={`Remove ${removing.name}?`} sub="It disappears from your store and this list. Past orders keep their history." onClose={() => setRemoving(null)}>
          <div className="modal-actions">
            <button className="btn" onClick={() => setRemoving(null)}>Keep product</button>
            <button className="btn btn-primary" onClick={confirmRemove}>Remove product</button>
          </div>
        </Modal>
      )}
    </>
  );
}

// Used for both "Add product" (product = null) and "Edit".
function ProductForm({ product, onClose, onSaved }: { product: AdminProduct | null; onClose: () => void; onSaved: (wasNew: boolean) => void }) {
  const { user } = useAuth();
  const isDemo = Boolean(user?.isDemo);
  const [name, setName] = useState(product?.name ?? '');
  const [format, setFormat] = useState(product?.format ?? '');
  const [kind, setKind] = useState(product?.kind ?? (isDemo ? 'sneakers' : 'vinyl'));
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [stock, setStock] = useState(product?.stock != null ? String(product.stock) : '');
  const [file, setFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const digital = kind === 'digital';

  // Show the chosen photo right away, and free the memory when it changes.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const currentPhoto = preview ?? (!removeImage && product?.imageUrl ? assetUrl(product.imageUrl) : null);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (!IMAGE_TYPES.includes(f.type)) return setError('Choose a JPG, PNG, WebP or GIF image.');
    if (f.size > MAX_IMAGE_BYTES) return setError('That image is over 5 MB. Choose a smaller one.');
    setError(null);
    setFile(f);
    setRemoveImage(false);
  };

  const removePhoto = () => {
    setFile(null);
    setRemoveImage(true);
    if (fileInput.current) fileInput.current.value = '';
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const priceNum = Number(price);
    if (!name.trim() || !format.trim()) return setError('Enter a name and format.');
    if (!price || !Number.isFinite(priceNum) || priceNum < 0) return setError('Enter a price, like 24 or 19.99.');
    if (!digital && (stock === '' || !Number.isInteger(Number(stock)) || Number(stock) < 0)) return setError('Enter how many copies you have, like 12.');

    const form = new FormData();
    form.append('name', name.trim());
    form.append('format', format.trim());
    form.append('kind', kind);
    form.append('priceCents', String(Math.round(priceNum * 100)));
    form.append('stock', digital ? '' : stock);
    if (file) form.append('image', file);
    if (removeImage && !file) form.append('removeImage', 'true');

    setBusy(true);
    try {
      if (product) await adminApi.updateProduct(product.id, form);
      else await adminApi.createProduct(form);
      onSaved(!product);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={product ? 'Edit product' : 'Add product'} sub={product ? 'Changes show in your store right away.' : 'It appears in your store right away.'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="field">
          Photo
          <div className="photo-picker">
            {currentPhoto ? <img className="photo-preview" src={currentPhoto} alt="Product photo preview" /> : <span className="photo-preview">No photo</span>}
            <div className="photo-actions">
              <button type="button" className="btn btn-small" onClick={() => fileInput.current?.click()}>
                <ImagePlus size={14} aria-hidden />{currentPhoto ? 'Change photo' : 'Choose photo'}
              </button>
              {currentPhoto && <button type="button" className="btn btn-small" onClick={removePhoto}>Remove photo</button>}
            </div>
            <input ref={fileInput} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-label="Product photo" onChange={(e) => pickFile(e.target.files?.[0])} />
          </div>
          <p className="photo-hint">Square photos look best. JPG, PNG, WebP or GIF, up to 5 MB.</p>
        </div>

        <label className="field">Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
        <label className="field">Format<input className="input" value={format} onChange={(e) => setFormat(e.target.value)} placeholder="e.g. Vinyl LP, signed" /></label>
        <label className="field">Type
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
            {isDemo ? (
              <>
                <option value="sneakers">Sneakers</option><option value="running">Running</option>
                <option value="basketball">Basketball</option><option value="loafers">Loafers</option>
                <option value="boots">Boots</option><option value="slides">Slides</option>
              </>
            ) : (
              <>
                <option value="vinyl">Vinyl</option><option value="cd">CD</option><option value="cassette">Cassette</option>
                <option value="digital">Digital</option><option value="merch">Merch</option>
              </>
            )}
          </select>
        </label>
        <div style={{ display: 'flex', gap: 12 }}>
          <label className="field" style={{ flex: 1 }}>Price (PHP)<input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
          {!digital && <label className="field" style={{ flex: 1 }}>Stock<input className="input" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} /></label>}
        </div>
        <ErrorNote text={error} />
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button>
        </div>
      </form>
    </Modal>
  );
}
