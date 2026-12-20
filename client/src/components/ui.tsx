import { useEffect, type ReactNode } from 'react';
import { assetUrl } from '../api/http';

export function PageHead({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {children}
    </div>
  );
}

const PILL: Record<string, string> = {
  paid: 'pill-ok', fulfilled: 'pill-ok', active: 'pill-ok', live: 'pill-ok', 'in stock': 'pill-ok',
  pending: 'pill-warn', unfulfilled: 'pill-warn', 'low stock': 'pill-warn',
  refunded: 'pill-bad', 'sold out': 'pill-bad',
  paused: 'pill-off', offline: 'pill-off', digital: 'pill-off',
};
export const Pill = ({ value }: { value: string }) => <span className={`pill ${PILL[value] ?? 'pill-off'}`}>{value}</span>;

// Album-cover stand-ins until real artwork is uploaded.
const COVERS = [
  { background: '#e8a33d', color: '#17140f' },
  { background: '#5c4f42', color: '#f2ede4' },
  { background: '#2e2922', color: '#f3c27a' },
  { background: '#9a7a55', color: '#17140f' },
  { background: '#3a2c14', color: '#f3c27a' },
];
export const coverStyle = (id: number) => COVERS[(id - 1) % COVERS.length];

export function Modal({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {sub && <p className="muted" style={{ margin: 0 }}>{sub}</p>}
        {children}
      </div>
    </div>
  );
}

export const ErrorNote = ({ text }: { text: string | null }) => (text ? <div className="form-error" role="alert">{text}</div> : null);

// Product photo, or a colored cover with the title when no photo was uploaded.
export function ProductImage({ id, name, imageUrl, className = 'cover', showTitle = true }: {
  id: number; name: string; imageUrl: string | null; className?: string; showTitle?: boolean;
}) {
  if (imageUrl) return <img className={`${className} cover-img`} src={assetUrl(imageUrl)} alt={name} loading="lazy" />;
  return (
    <div className={className} style={coverStyle(id)} role="img" aria-label={name}>
      {showTitle && <span className="serif">{name}</span>}
    </div>
  );
}
