import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Minus, Plus, Tag, X } from 'lucide-react';
import { authApi, errorText, money, shopApi, type Product, type ShopDiscount, type Store, type TopProduct } from '../../api/coda';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { ErrorNote, ProductImage } from '../../components/ui';
import ShopHeader from './ShopHeader';

const KIND_LABEL: Record<string, string> = {
  vinyl: 'Vinyl', cd: 'CD', digital: 'Digital', cassette: 'Cassette', merch: 'Merch',
  sneakers: 'Sneakers', running: 'Running', basketball: 'Basketball', loafers: 'Loafers', boots: 'Boots', slides: 'Slides',
};

export default function Storefront() {
  const { user, loading: authLoading, setUser } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [discounts, setDiscounts] = useState<ShopDiscount[]>([]);
  const [store, setStore] = useState<Store | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState('');
  const [open, setOpen] = useState(false);

  const load = () =>
    Promise.all([shopApi.products(), shopApi.store(), shopApi.discounts(), shopApi.topProducts()])
      .then(([p, s, d, top]) => {
        setProducts(p);
        setStore(s);
        setDiscounts(d);
        setTopProducts(top);
        setLoadError(null);
      })
      .catch((e) => setLoadError(errorText(e)));
  useEffect(() => { load(); }, [user?.isDemo]);

  const startDemo = async () => {
    const { user: demo } = await authApi.demo('customer');
    setFilter('all');
    setSearch('');
    setUser(demo);
  };

  const kinds = useMemo(() => [...new Set(products.map((p) => p.kind))], [products]);
  const term = search.trim().toLowerCase();
  const shown = products.filter((p) => {
    const matchesKind = filter === 'all' || p.kind === filter;
    const matchesSearch = !term || `${p.name} ${p.format} ${p.kind}`.toLowerCase().includes(term);
    return matchesKind && matchesSearch;
  });
  const featured = products[0];
  const accent = store?.accentColor ?? '#e8a33d';

  const scrollToCatalog = () => {
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const applyPromo = (code: string) => {
    setSelectedCode(code);
    toast(`Promo code ${code} ready in your cart`);
  };

  return (
    <div style={{ '--accent': accent } as CSSProperties}>
      <ShopHeader
        onCart={() => setOpen(true)}
        search={search}
        onSearch={setSearch}
        onSearchSubmit={scrollToCatalog}
      />

      <div className="shop-wrap">
        {!authLoading && !user && (
          <div className="demo-shortcut">
            <div>
              <strong>Just browsing?</strong>{' '}
              <span className="muted">No account needed. Everything is sample data.</span>
            </div>
            <button
              type="button"
              className="btn btn-small"
              style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
              onClick={startDemo}
            >
              Shop the demo store
            </button>
          </div>
        )}
        {loadError && <ErrorNote text={loadError} />}
        {store && !store.isOnline && (
          <p className="offline-note">We’re offline for a moment, so checkout is paused. You can still browse the catalog.</p>
        )}

        {featured && (
          <section className="hero">
            <div>
              <div className="eyebrow">New release</div>
              <h1>{featured.name}</h1>
              <p>{featured.format}. Pressed in a limited run, available while stock lasts.</p>
              <button className="btn btn-primary" style={{ minHeight: 46 }} disabled={!featured.inStock} onClick={() => cart.add(featured.id)}>
                {featured.inStock ? `Add to cart, ${money(featured.price)}` : 'Sold out'}
              </button>
            </div>
            <ProductImage id={featured.id} name={featured.name} imageUrl={featured.imageUrl} />
          </section>
        )}

        {discounts.length > 0 && <DiscountCarousel discounts={discounts} onApply={applyPromo} />}

        {topProducts.length > 0 && (
          <section id="top-products" className="shop-section">
            <div className="section-head">
              <div>
                <div className="eyebrow">Most popular</div>
                <h2 className="section-title">Top products</h2>
              </div>
              <span className="muted" style={{ fontSize: 13 }}>{topProducts.length} best-ranked releases</span>
            </div>
            <div className="product-grid">
              {topProducts.map((p, i) => (
                <article key={p.id} className="product">
                  <div className="product-cover-wrap">
                    <ProductImage id={p.id} name={p.name} imageUrl={p.imageUrl} />
                    <span className="top-badge">#{i + 1} · {p.sold} sold</span>
                  </div>
                  <div className="product-meta">
                    <span>{p.name}<small>{p.format}</small></span>
                    <span>{money(p.price)}</span>
                  </div>
                  <button className="btn" disabled={!p.inStock} onClick={() => cart.add(p.id)}>
                    {!p.inStock ? 'Sold out' : cart.cart[p.id] ? `In cart (${cart.cart[p.id]}), add another` : 'Add to cart'}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        <section id="shop" className="shop-section">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <h2 className="section-title">Shop the catalog</h2>
              {term && (
                <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>
                  Showing {shown.length} {shown.length === 1 ? 'result' : 'results'} for “{search.trim()}”{' '}
                  <button type="button" className="link-btn" onClick={() => setSearch('')}>Clear search</button>
                </p>
              )}
            </div>
            <div className="tabs">
              {['all', ...kinds].map((k) => (
                <button key={k} className="tab" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                  {k === 'all' ? 'All' : KIND_LABEL[k] ?? k}
                </button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? (
            <div className="empty" style={{ marginTop: 24, border: '1px solid var(--line)', borderRadius: 10 }}>
              No products match your search{filter !== 'all' ? ` in ${KIND_LABEL[filter] ?? filter}` : ''}.{' '}
              <button type="button" className="link-btn" onClick={() => { setSearch(''); setFilter('all'); }}>
                Show all products
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {shown.map((p) => (
                <article key={p.id} className="product">
                  <ProductImage id={p.id} name={p.name} imageUrl={p.imageUrl} />
                  <div className="product-meta">
                    <span>{p.name}<small>{p.format}</small></span>
                    <span>{money(p.price)}</span>
                  </div>
                  <button className="btn" disabled={!p.inStock} onClick={() => cart.add(p.id)}>
                    {!p.inStock ? 'Sold out' : cart.cart[p.id] ? `In cart (${cart.cart[p.id]}), add another` : 'Add to cart'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <footer className="shop-footer" id="about">
        <div className="shop-wrap">
          <div style={{ maxWidth: 520 }}>
            <h2 className="section-title" style={{ fontSize: 30, marginBottom: 10 }}>Made for listeners.</h2>
            <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
              {store?.storeName ?? 'Coda Records'} is an independent label releasing music on vinyl, CD, cassette and digital.
            </p>
          </div>
          <div className="muted" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <span>{store?.contactEmail}</span>
            <Link to={user?.role === 'admin' ? '/admin' : '/admin/signin'}>Store admin</Link>
          </div>
        </div>
      </footer>

      {open && (
        <CartDrawer
          products={products}
          storeOnline={store?.isOnline ?? true}
          initialCode={selectedCode}
          onClose={() => setOpen(false)}
          onOrdered={load}
        />
      )}
    </div>
  );
}

function DiscountCarousel({ discounts, onApply }: { discounts: ShopDiscount[]; onApply: (code: string) => void }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = discounts.length;
  const activeIdx = count > 0 ? idx % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIdx((current) => (current + 1) % count);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  const step = (delta: number) => setIdx((current) => (current + delta + count) % count);

  return (
    <section
      className="promo-carousel"
      aria-label="Product discounts"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="promo-viewport">
        <div className="promo-track" style={{ transform: `translateX(-${activeIdx * 100}%)` }}>
          {discounts.map((d) => {
            const headline = d.percentOff ? `${d.percentOff}% OFF` : `${money(d.amountOff ?? 0)} OFF`;
            const description = d.description.replace(/\$(\d)/g, '₱$1');
            return (
              <div key={d.id} className="promo-slide">
                <div className="promo-copy">
                  <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Tag size={12} aria-hidden /> Product discount
                  </div>
                  <h3>{headline}</h3>
                  <p>{description}</p>
                </div>
                <div className="promo-actions">
                  <span className="promo-code">Code: <b>{d.code}</b></span>
                  <button type="button" className="btn btn-primary" onClick={() => onApply(d.code)}>
                    Use code
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button type="button" className="promo-arrow promo-prev" onClick={() => step(-1)} aria-label="Previous discount">
              <ChevronLeft size={18} aria-hidden />
            </button>
            <button type="button" className="promo-arrow promo-next" onClick={() => step(1)} aria-label="Next discount">
              <ChevronRight size={18} aria-hidden />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="promo-dots" role="tablist" aria-label="Discount slides">
          {discounts.map((d, i) => (
            <button
              key={d.id}
              type="button"
              className="promo-dot"
              aria-label={`Show discount ${d.code}`}
              aria-selected={i === activeIdx}
              onClick={() => setIdx(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CartDrawer({ products, storeOnline, initialCode, onClose, onOrdered }: {
  products: Product[]; storeOnline: boolean; initialCode: string; onClose: () => void; onOrdered: () => void;
}) {
  const { user } = useAuth();
  const { cart, add, decrease, remove, clear } = useCart();
  const [code, setCode] = useState(initialCode);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<{ number: string; total: number } | null>(null);

  useEffect(() => {
    setCode((prev) => prev || initialCode);
  }, [initialCode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const lines = products.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] }));
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);

  const checkout = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user && (!guestName.trim() || !guestEmail.trim())) return setError('Enter your name and email, or sign in.');
    setBusy(true);
    try {
      const res = await shopApi.checkout({
        items: lines.map((l) => ({ productId: l.id, qty: l.qty })),
        discountCode: code.trim() || undefined,
        guest: user ? undefined : { name: guestName.trim(), email: guestEmail.trim() },
      });
      setPlaced(res);
      clear();
      onOrdered();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your cart">
        <div className="drawer-head">
          Your cart
          <button className="icon-btn" onClick={onClose} aria-label="Close cart"><X size={18} /></button>
        </div>

        {placed ? (
          <div className="drawer-body" style={{ paddingTop: 24 }}>
            <h3 style={{ fontWeight: 500, fontSize: 20, margin: '0 0 8px' }}>Order {placed.number} placed</h3>
            <p className="muted">Total charged: {money(placed.total)}. We’ll email you when it ships.</p>
            {user?.role === 'customer' && <Link to="/account">See my orders</Link>}
          </div>
        ) : lines.length === 0 ? (
          <div className="drawer-body"><p className="muted">Your cart is empty. Add a record to get started.</p></div>
        ) : (
          <form onSubmit={checkout} style={{ display: 'contents' }} noValidate>
            <div className="drawer-body">
              {lines.map((l) => (
                <div key={l.id} className="list-row">
                  <ProductImage id={l.id} name={l.name} imageUrl={l.imageUrl} className="thumb" showTitle={false} />
                  <span style={{ flex: 1, minWidth: 0 }}>{l.name}<small className="muted" style={{ display: 'block' }}>{money(l.price)} each</small></span>
                  <span className="qty">
                    <button type="button" onClick={() => decrease(l.id)} aria-label={`One fewer ${l.name}`}><Minus size={14} /></button>
                    <span>{l.qty}</span>
                    <button type="button" onClick={() => add(l.id)} aria-label={`One more ${l.name}`}><Plus size={14} /></button>
                  </span>
                  <button type="button" className="icon-btn" onClick={() => remove(l.id)} aria-label={`Remove ${l.name}`}><X size={14} /></button>
                </div>
              ))}
              <label className="field">Discount code
                <input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. LISTEN10" />
              </label>
              {!user && (
                <>
                  <p className="muted" style={{ margin: '18px 0 0', fontSize: 13 }}>
                    Checking out as a guest. <Link to="/signin">Sign in</Link> to track your orders.
                  </p>
                  <label className="field">Name<input className="input" value={guestName} onChange={(e) => setGuestName(e.target.value)} autoComplete="name" /></label>
                  <label className="field">Email<input className="input" type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} autoComplete="email" /></label>
                </>
              )}
              <ErrorNote text={error} />
            </div>
            <div className="drawer-foot">
              <div className="total-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <p className="muted" style={{ fontSize: 12, margin: '0 0 12px' }}>Discounts are applied when you place the order.</p>
              <button className="btn btn-primary btn-block" disabled={busy || !storeOnline}>
                {!storeOnline ? 'Checkout paused' : busy ? 'Placing order…' : 'Place order'}
              </button>
            </div>
          </form>
        )}
      </aside>
    </>
  );
}
