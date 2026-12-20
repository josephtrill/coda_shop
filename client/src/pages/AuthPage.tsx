import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, errorText } from '../api/coda';
import { useAuth } from '../context/AuthContext';
import { ErrorNote } from '../components/ui';

const COPY = {
  shop: {
    panel: '#e8a33d', brand: 'RECORDS', eyebrow: 'For listeners', hero: 'Your records, all in one place.',
    sub: 'Sign in to track your orders and check out faster.',
    switchTo: '/admin/signin', switchText: 'Store owner? Sign in to the dashboard',
    dest: '/', demoTitle: 'Just browsing?', demoBtn: 'Shop the demo store',
  },
  admin: {
    panel: '#9a7a55', brand: 'COMMERCE', eyebrow: 'For store owners', hero: 'Run your store, in tune.',
    sub: 'Orders, products, customers and sales, all from one dashboard.',
    switchTo: '/signin', switchText: 'Shopping instead? Go to the listener sign in',
    dest: '/admin', demoTitle: 'Want a look around first?', demoBtn: 'Open the demo dashboard',
  },
};

export default function AuthPage({ variant }: { variant: 'shop' | 'admin' }) {
  const c = COPY[variant];
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const registering = variant === 'shop' && mode === 'up';

  const run = async (action: () => ReturnType<typeof authApi.login>) => {
    setError(null);
    setBusy(true);
    try {
      const { user } = await action();
      setUser(user);
      navigate(c.dest);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (registering && !name.trim()) return setError('Enter your name.');
    if (!email.trim() || !password) return setError('Enter your email and password.');
    if (registering && password.length < 8) return setError('Use at least 8 characters for your password.');
    run(() =>
      registering ? authApi.register(name, email, password)
        : variant === 'admin' ? authApi.adminLogin(email, password)
        : authApi.login(email, password),
    );
  };

  return (
    <div className="auth">
      <section className="auth-panel" style={{ background: c.panel }}>
        <Link to={variant === 'shop' ? '/' : '/admin/signin'} style={{ textDecoration: 'none' }}>
          <span className="serif" style={{ fontSize: 32 }}>coda</span>{' '}
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.14em' }}>{c.brand}</span>
        </Link>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600 }}>{c.eyebrow}</div>
          <h1>{c.hero}</h1>
          <p>{c.sub}</p>
        </div>
        <Link to={c.switchTo}>{c.switchText}</Link>
      </section>

      <section className="auth-form">
        <div>
          {variant === 'shop' && (
            <div className="segmented">
              <button aria-pressed={mode === 'in'} onClick={() => { setMode('in'); setError(null); }}>Sign in</button>
              <button aria-pressed={mode === 'up'} onClick={() => { setMode('up'); setError(null); }}>Create account</button>
            </div>
          )}
          <h2 style={{ fontSize: 24, fontWeight: 500, margin: '28px 0 4px' }}>
            {registering ? 'Create your account' : 'Welcome back'}
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            {registering ? 'Join to track your orders.' : variant === 'admin' ? 'Sign in to manage your store.' : 'Sign in to your listener account.'}
          </p>

          <form onSubmit={submit} noValidate>
            {registering && (
              <label className="field">Full name
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </label>
            )}
            <label className="field">Email
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
            </label>
            <label className="field">Password
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={registering ? 'new-password' : 'current-password'} />
            </label>
            <ErrorNote text={error} />
            <button className="btn btn-primary btn-block" style={{ marginTop: 22 }} disabled={busy}>
              {busy ? 'One moment…' : registering ? 'Create account' : 'Sign in'}
            </button>
          </form>
          {variant === 'admin' && (
            <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>Store owner accounts are added in the database (see the README).</p>
          )}

          <div className="divider">or</div>
          <div className="demo-box">
            <div style={{ fontWeight: 500 }}>{c.demoTitle}</div>
            <p>No account needed. Everything is sample data.</p>
            <button className="btn btn-block" style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }} disabled={busy}
              onClick={() => run(() => authApi.demo(variant === 'shop' ? 'customer' : 'admin'))}>
              {c.demoBtn}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
