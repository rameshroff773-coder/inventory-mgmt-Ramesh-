import { Fragment, useState } from 'react';
import { api, useFetch, useDebounce, qs, metres, num, dateOnly } from '../../lib.js';
import { PageHeader, Badge, Bar, Spinner, ErrorBox, Empty, useToast } from '../../components/ui.jsx';

function RollList({ product, onChanged }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/rolls?product=${product._id}`);
  const markDamaged = async (r) => {
    if (!window.confirm(`Mark roll ${r.rollCode} (${metres(r.remaining)} left) as damaged? It will be removed from available stock.`)) return;
    try {
      await api.post(`/rolls/${r._id}/damage`, {});
      toast(`${r.rollCode} marked as damaged`);
      reload();
      onChanged();
    } catch (e) { toast(e.message, 'bad'); }
  };
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data.length) return <Empty title="No rolls in stock" hint="Use Add stock to record a delivery." />;
  return (
    <div className="rolls">
      {data.map((r) => (
        <div className="roll" key={r._id}>
          <div><strong>{r.rollCode}</strong><small>{r.vendor?.name} &middot; received {dateOnly(r.receivedAt)}</small></div>
          <div className="roll-len">
            <span>{metres(r.remaining)} <small>of {metres(r.originalLength)}</small></span>
            <Bar value={r.remaining} max={r.originalLength} />
          </div>
          <button className="btn sm danger-ghost" onClick={() => markDamaged(r)}>Mark damaged</button>
        </div>
      ))}
    </div>
  );
}

export default function Inventory() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [low, setLow] = useState(false);
  const [open, setOpen] = useState(null);
  const q = useDebounce(search);
  const cats = useFetch('/products/categories');
  const { data, loading, error, reload } = useFetch(`/products${qs({ search: q, category, lowStock: low })}`);

  return (
    <>
      <PageHeader title="Inventory" sub="Available rolls and tape length for every active product. Select a row to see each roll.">
        {data && <span className="count">{data.length} products</span>}
      </PageHeader>
      <div className="toolbar">
        <input type="search" placeholder="Search by name, SKU or brand" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {(cats.data || []).map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> Low stock only</label>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <Spinner /> : data && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>SKU</th><th>Product</th><th className="hide-sm">Category</th><th className="hide-sm">Brand</th><th className="r">Rolls</th><th className="r">Total length</th><th>Status</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <Fragment key={p._id}>
                  <tr className="clickable" onClick={() => setOpen(open === p._id ? null : p._id)} aria-expanded={open === p._id}>
                    <td className="mono">{p.sku}</td>
                    <td><strong>{p.name}</strong></td>
                    <td className="hide-sm">{p.category}</td>
                    <td className="hide-sm">{p.brand}</td>
                    <td className="r">{num(p.rollCount)}</td>
                    <td className="r">{metres(p.totalLength)}</td>
                    <td>{p.rollCount === 0 ? <Badge kind="bad">Out of stock</Badge> : p.lowStock ? <Badge kind="warn">Low stock</Badge> : <Badge kind="ok">In stock</Badge>}</td>
                  </tr>
                  {open === p._id && (
                    <tr className="detail"><td colSpan={7}><RollList product={p} onChanged={reload} /></td></tr>
                  )}
                </Fragment>
              ))}
              {data.length === 0 && <tr><td colSpan={7}><Empty title="No products found" hint="Try a different search or clear the filters." /></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
