import { useState } from 'react';
import { api, useFetch, useDebounce, qs, metres, inr } from '../../lib.js';
import { PageHeader, Badge, Field, Modal, Spinner, ErrorBox, Empty, useToast } from '../../components/ui.jsx';

const blank = { name: '', sku: '', category: '', brand: '', widthMm: '', thicknessMm: '', standardRollLength: '', purchasePrice: '', sellingPrice: '', minStock: '0' };
const NUM = ['widthMm', 'thicknessMm', 'standardRollLength', 'purchasePrice', 'sellingPrice', 'minStock'];

function ProductForm({ initial, categories, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(initial ? Object.fromEntries(Object.keys(blank).map((k) => [k, String(initial[k] ?? '')])) : blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    ['name', 'sku', 'category', 'brand'].forEach((k) => { if (!f[k].trim()) e[k] = 'Required'; });
    ['widthMm', 'thicknessMm', 'standardRollLength'].forEach((k) => { if (!(Number(f[k]) > 0)) e[k] = 'Enter a value above 0'; });
    ['purchasePrice', 'sellingPrice', 'minStock'].forEach((k) => { if (f[k] === '' || Number(f[k]) < 0) e[k] = 'Enter 0 or more'; });
    if (!e.purchasePrice && !e.sellingPrice && Number(f.sellingPrice) < Number(f.purchasePrice)) e.sellingPrice = 'Selling price is below purchase price';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body = { ...f };
    NUM.forEach((k) => { body[k] = Number(f[k]); });
    try {
      if (initial) await api.put(`/products/${initial._id}`, body); else await api.post('/products', body);
      toast(initial ? 'Product updated' : 'Product added');
      onSaved();
    } catch (err) { toast(err.message, 'bad'); }
    setBusy(false);
  };

  const text = (k, label, extra = {}) => (
    <Field label={label} error={errors[k]}><input value={f[k]} onChange={set(k)} className={errors[k] ? 'err' : ''} {...extra} /></Field>
  );
  const number = (k, label, step = '0.01') => text(k, label, { type: 'number', min: '0', step });

  return (
    <Modal title={initial ? 'Edit product' : 'Add product'} onClose={onClose} wide>
      <form className="form-grid" onSubmit={submit} noValidate>
        <div className="span2">{text('name', 'Product name')}</div>
        {text('sku', 'SKU', { disabled: !!initial, style: { textTransform: 'uppercase' } })}
        <Field label="Category / type" error={errors.category}>
          <input list="cats" value={f.category} onChange={set('category')} className={errors.category ? 'err' : ''} />
          <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        {text('brand', 'Brand / manufacturer')}
        {number('standardRollLength', 'Standard roll length (m)')}
        {number('widthMm', 'Width (mm)')}
        {number('thicknessMm', 'Thickness (mm)')}
        {number('purchasePrice', 'Purchase price per m (INR)')}
        {number('sellingPrice', 'Selling price per m (INR)')}
        <div className="span2"><Field label="Minimum stock level (m)" error={errors.minStock} hint="The product shows as low stock when its total available length falls below this.">
          <input type="number" min="0" value={f.minStock} onChange={set('minStock')} className={errors.minStock ? 'err' : ''} />
        </Field></div>
        <div className="span2 modal-actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</button></div>
      </form>
    </Modal>
  );
}

export default function Products() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const q = useDebounce(search);
  const cats = useFetch('/products/categories');
  const { data, loading, error, reload } = useFetch(`/products${qs({ search: q, category, active: all ? 'all' : 'true' })}`);

  const toggle = async (p) => {
    if (p.active && !window.confirm(`Deactivate ${p.name}? It will be hidden from stock entry and cutting. Existing history is kept.`)) return;
    try { await api.patch(`/products/${p._id}/active`, { active: !p.active }); toast(p.active ? 'Product deactivated' : 'Product reactivated'); reload(); }
    catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <>
      <PageHeader title="Products" sub="Maintain the tape catalogue, prices and minimum stock levels.">
        <button className="btn primary" onClick={() => setEditing('new')}>Add product</button>
      </PageHeader>
      <div className="toolbar">
        <input type="search" placeholder="Search by name, SKU or brand" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {(cats.data || []).map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Include deactivated</label>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <Spinner /> : data && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>SKU</th><th>Product</th><th className="hide-sm">Size</th><th className="r hide-sm">Buy / sell per m</th><th className="r">Min. stock</th><th className="r">In stock</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p._id} className={p.active ? '' : 'inactive'}>
                  <td className="mono">{p.sku}</td>
                  <td><strong>{p.name}</strong><small className="block">{p.brand} &middot; {p.category}</small></td>
                  <td className="hide-sm nowrap">{p.widthMm} x {p.thicknessMm} mm<small className="block">{p.standardRollLength} m rolls</small></td>
                  <td className="r hide-sm nowrap">{inr(p.purchasePrice)} / {inr(p.sellingPrice)}</td>
                  <td className="r">{metres(p.minStock)}</td>
                  <td className="r">{metres(p.totalLength)}</td>
                  <td>{!p.active ? <Badge>Inactive</Badge> : p.lowStock ? <Badge kind="warn">Low stock</Badge> : <Badge kind="ok">Active</Badge>}</td>
                  <td className="actions"><button className="btn sm" onClick={() => setEditing(p)}>Edit</button><button className="btn sm" onClick={() => toggle(p)}>{p.active ? 'Deactivate' : 'Reactivate'}</button></td>
                </tr>
              ))}
              {data.length === 0 && <tr><td colSpan={8}><Empty title="No products found" /></td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ProductForm initial={editing === 'new' ? null : editing} categories={cats.data || []} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); cats.reload(); }} />
      )}
    </>
  );
}
