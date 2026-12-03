import { useState } from 'react';
import { api, useFetch, useDebounce, qs, metres, inr, num, dateOnly } from '../../lib.js';
import { PageHeader, Badge, Field, Modal, Spinner, ErrorBox, Empty, useToast } from '../../components/ui.jsx';

function VendorForm({ initial, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ name: initial?.name || '', contactPerson: initial?.contactPerson || '', email: initial?.email || '', phone: initial?.phone || '', address: initial?.address || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!f.name.trim()) e.name = 'Vendor name is required';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    if (f.phone && !/^[0-9+()\-\s]{7,20}$/.test(f.phone)) e.phone = 'Enter a valid phone number';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (initial) await api.put(`/vendors/${initial._id}`, f); else await api.post('/vendors', f);
      toast(initial ? 'Vendor updated' : 'Vendor added');
      onSaved();
    } catch (err) { toast(err.message, 'bad'); }
    setBusy(false);
  };
  return (
    <Modal title={initial ? 'Edit vendor' : 'Add vendor'} onClose={onClose}>
      <form className="form-grid" onSubmit={submit} noValidate>
        <div className="span2"><Field label="Vendor name" error={errors.name}><input value={f.name} onChange={set('name')} className={errors.name ? 'err' : ''} /></Field></div>
        <Field label="Contact person"><input value={f.contactPerson} onChange={set('contactPerson')} /></Field>
        <Field label="Phone" error={errors.phone}><input value={f.phone} onChange={set('phone')} className={errors.phone ? 'err' : ''} /></Field>
        <div className="span2"><Field label="Email" error={errors.email}><input type="email" value={f.email} onChange={set('email')} className={errors.email ? 'err' : ''} /></Field></div>
        <div className="span2"><Field label="Address"><input value={f.address} onChange={set('address')} /></Field></div>
        <div className="span2 modal-actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy}>{busy ? 'Saving...' : 'Save vendor'}</button></div>
      </form>
    </Modal>
  );
}

function VendorHistory({ vendor, onClose }) {
  const { data, loading, error } = useFetch(`/vendors/${vendor._id}/history`);
  return (
    <Modal title={`${vendor.name}: purchase history`} onClose={onClose} wide>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} /> : (
        <>
          <h3 className="sub-h">Products purchased</h3>
          {data.products.length === 0 ? <Empty title="No purchases yet" /> : (
            <div className="table-wrap flat"><table>
              <thead><tr><th>Product</th><th className="r">Rolls</th><th className="r">Length</th><th className="r">Spend</th><th className="hide-sm">Last purchase</th></tr></thead>
              <tbody>{data.products.map((p) => <tr key={p._id}><td><strong>{p.name}</strong><small className="block">{p.sku}</small></td><td className="r">{num(p.rolls)}</td><td className="r">{metres(p.metres)}</td><td className="r">{inr(p.spend)}</td><td className="hide-sm">{dateOnly(p.last)}</td></tr>)}</tbody>
            </table></div>
          )}
          <h3 className="sub-h">Recent receipts</h3>
          <div className="table-wrap flat"><table>
            <thead><tr><th>Date</th><th>Product</th><th>Roll</th><th className="r">Length</th><th className="hide-sm">Invoice</th></tr></thead>
            <tbody>{data.purchases.slice(0, 40).map((t) => <tr key={t._id}><td className="nowrap">{dateOnly(t.createdAt)}</td><td>{t.product?.name}</td><td className="mono">{t.rollCode}</td><td className="r">{metres(t.length)}</td><td className="hide-sm">{t.invoiceNo}</td></tr>)}</tbody>
          </table></div>
        </>
      )}
    </Modal>
  );
}

export default function Vendors() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useFetch(`/vendors${qs({ search: q })}`);

  const toggle = async (v) => {
    try { await api.patch(`/vendors/${v._id}/active`, { active: !v.active }); toast(v.active ? 'Vendor deactivated' : 'Vendor reactivated'); reload(); }
    catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <>
      <PageHeader title="Vendors" sub="Supplier contacts and what has been bought from each.">
        <button className="btn primary" onClick={() => setEditing('new')}>Add vendor</button>
      </PageHeader>
      <div className="toolbar"><input type="search" placeholder="Search vendors" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search vendors" /></div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <Spinner /> : data && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Vendor</th><th className="hide-sm">Contact</th><th className="r">Rolls bought</th><th className="r hide-sm">Total spend</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((v) => (
                <tr key={v._id} className={v.active ? '' : 'inactive'}>
                  <td><strong>{v.name}</strong><small className="block">{v.address}</small></td>
                  <td className="hide-sm">{v.contactPerson}<small className="block">{[v.phone, v.email].filter(Boolean).join(' / ')}</small></td>
                  <td className="r">{num(v.rollsPurchased)}</td>
                  <td className="r hide-sm">{inr(v.totalSpend)}</td>
                  <td>{v.active ? <Badge kind="ok">Active</Badge> : <Badge>Inactive</Badge>}</td>
                  <td className="actions"><button className="btn sm" onClick={() => setViewing(v)}>History</button><button className="btn sm" onClick={() => setEditing(v)}>Edit</button><button className="btn sm" onClick={() => toggle(v)}>{v.active ? 'Deactivate' : 'Reactivate'}</button></td>
                </tr>
              ))}
              {data.length === 0 && <tr><td colSpan={6}><Empty title="No vendors found" /></td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {editing && <VendorForm initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {viewing && <VendorHistory vendor={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
