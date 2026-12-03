import { Link } from 'react-router-dom';
import { useFetch, metres, num, inr, dateTime } from '../../lib.js';
import { PageHeader, Badge, Bar, Spinner, ErrorBox, Empty } from '../../components/ui.jsx';

const KIND = { receipt: ['ok', 'Received'], cut: ['info', 'Cut'], damage: ['bad', 'Damaged'] };

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard');
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading && !data) return <Spinner />;
  const kpis = [
    ['Products', num(data.totalProducts), 'active in catalogue'],
    ['Available rolls', num(data.totalRolls), `${data.damagedRolls} damaged, excluded`],
    ['Inventory', metres(data.totalLength), 'tape on the shelf'],
    ['Inventory value', inr(data.totalValue), 'at purchase cost'],
  ];
  return (
    <>
      <PageHeader title="Dashboard" sub="Live position of the tape store." />
      <div className="kpis">
        {kpis.map(([label, value, note]) => <div className="kpi" key={label}><small>{label}</small><strong>{value}</strong><span>{note}</span></div>)}
      </div>
      <div className="two-col">
        <section className="panel">
          <div className="panel-head"><h2>Low-stock products</h2><Badge kind={data.lowStock.length ? 'warn' : 'ok'}>{data.lowStock.length} below minimum</Badge></div>
          {data.lowStock.length === 0 ? <Empty title="Everything is above its minimum" /> : (
            <div className="table-wrap flat">
              <table>
                <thead><tr><th>Product</th><th className="r">Available</th><th className="r">Minimum</th><th className="hide-sm">Level</th></tr></thead>
                <tbody>
                  {data.lowStock.slice(0, 12).map((p) => (
                    <tr key={p._id}>
                      <td><strong>{p.name}</strong><small className="block">{p.sku}</small></td>
                      <td className="r bad-text">{metres(p.totalLength)}</td>
                      <td className="r">{metres(p.minStock)}</td>
                      <td className="hide-sm"><Bar value={p.totalLength} max={p.minStock} kind="warn" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.lowStock.length > 12 && <p className="more"><Link to="/admin/inventory">View all {data.lowStock.length} in Inventory (tick Low stock only)</Link></p>}
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Recent stock movements</h2><Link to="/admin/history" className="link-btn">All history</Link></div>
          <ul className="feed">
            {data.recent.map((t) => (
              <li key={t._id}>
                <Badge kind={KIND[t.type][0]}>{KIND[t.type][1]}</Badge>
                <div><strong>{t.product?.name}</strong><small className="block">{t.rollCode} &middot; {dateTime(t.createdAt)}</small></div>
                <span>{t.type === 'receipt' ? '+' : '-'}{metres(t.length)}</span>
              </li>
            ))}
            {data.recent.length === 0 && <Empty title="No movements yet" />}
          </ul>
        </section>
      </div>
    </>
  );
}
