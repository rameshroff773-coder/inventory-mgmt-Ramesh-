import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useFetch, useDebounce, qs, metres } from '../lib.js';

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, kind = 'ok') => {
    const id = Math.random();
    setItems((l) => [...l, { id, message, kind }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

export const Spinner = ({ full }) => <div className={full ? 'spinner-full' : 'spinner-wrap'}><span className="spinner" aria-label="Loading" /></div>;

export const PageHeader = ({ title, sub, children }) => (
  <div className="page-head">
    <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    <div className="page-actions">{children}</div>
  </div>
);

export const Badge = ({ kind = 'neutral', children }) => <span className={`badge ${kind}`}>{children}</span>;
export const ErrorBox = ({ message, onRetry }) => (
  <div className="notice bad" role="alert">{message}{onRetry && <button className="btn sm" onClick={onRetry}>Try again</button>}</div>
);
export const Empty = ({ title, hint }) => <div className="empty"><strong>{title}</strong>{hint && <span>{hint}</span>}</div>;

export function Field({ label, error, hint, children }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">&times;</button></div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export const Bar = ({ value, max, kind }) => (
  <span className={`bar ${kind || ''}`}><i style={{ width: `${Math.max(0, Math.min(100, (value / (max || 1)) * 100))}%` }} /></span>
);

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}

export function ProductPicker({ value, onChange, error }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const dq = useDebounce(q, 200);
  const { data, loading } = useFetch(open ? `/products${qs({ search: dq })}` : null);
  if (value) {
    return (
      <div className="picked">
        <div><strong>{value.name}</strong><small>{value.sku} &middot; {value.brand} &middot; {value.rollCount} rolls / {metres(value.totalLength)} in stock</small></div>
        <button type="button" className="btn sm" onClick={() => { onChange(null); setQ(''); }}>Change</button>
      </div>
    );
  }
  return (
    <div className="picker">
      <input className={error ? 'err' : ''} placeholder="Search by product name, SKU or brand" value={q} autoComplete="off"
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
      {open && (
        <ul className="picker-list">
          {loading && <li className="muted">Searching...</li>}
          {data && data.length === 0 && <li className="muted">No active products match</li>}
          {data && data.slice(0, 40).map((p) => (
            <li key={p._id} onMouseDown={(e) => { e.preventDefault(); onChange(p); setOpen(false); }}>
              <strong>{p.name}</strong><small>{p.sku} &middot; {p.rollCount} rolls &middot; {metres(p.totalLength)}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
