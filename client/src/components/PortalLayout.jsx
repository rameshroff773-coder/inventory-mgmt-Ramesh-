import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { usePageMeta } from '../lib.js';

const BASE_NAV = [
  ['inventory', 'Inventory'],
  ['add-stock', 'Add stock'],
  ['cut', 'Cut tape'],
  ['history', 'Stock history'],
];

export default function PortalLayout({ kind }) {
  const admin = kind === 'admin';
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  usePageMeta(`${admin ? 'Admin' : 'Employee'} Portal | Motobond Industries`, 'Motobond Industries inventory management portal.');
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    let m = document.querySelector('meta[name="robots"]');
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
    m.content = 'noindex';
    return () => m.remove();
  }, []);

  const items = [
    ...(admin ? [['', 'Dashboard']] : []),
    ...BASE_NAV,
    ...(admin ? [['products', 'Products'], ['vendors', 'Vendors']] : []),
  ];

  return (
    <div className="portal">
      <header className="portal-top">
        <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>&#9776;</button>
        <strong>Motobond {admin ? 'Admin' : 'Employee'}</strong>
      </header>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link to="/" className="brand"><span className="mark" />Motobond<small>{admin ? 'Admin portal' : 'Employee portal'}</small></Link>
        <nav>
          {items.map(([to, label]) => (
            <NavLink key={label} to={`/${kind}/${to}`.replace(/\/$/, '')} end={to === ''}>{label}</NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <Link to={admin ? '/employee' : '/admin'}>Switch to {admin ? 'employee' : 'admin'} portal</Link>
          <Link to="/">Back to website</Link>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main className="portal-main"><Outlet /></main>
    </div>
  );
}
