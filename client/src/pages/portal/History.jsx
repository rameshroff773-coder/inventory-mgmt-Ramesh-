import { useEffect, useState } from 'react';
import { useFetch, useDebounce, qs, metres, dateTime } from '../../lib.js';
import { PageHeader, Badge, Spinner, ErrorBox, Empty, Pagination } from '../../components/ui.jsx';

const KIND = { receipt: ['ok', 'Received'], cut: ['info', 'Cut'], damage: ['bad', 'Damaged'] };

export default function History() {
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  useEffect(() => setPage(1), [type, q, from, to]);
  const { data, loading, error, reload } = useFetch(`/transactions${qs({ type, q, from, to, page })}`);

  return (
    <>
      <PageHeader title="Stock history" sub="Every receipt, cut and damage adjustment, newest first.">
        {data && <span className="count">{data.total} records</span>}
      </PageHeader>
      <div className="toolbar">
        <input type="search" placeholder="Search product, SKU or roll ID" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search history" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Movement type">
          <option value="">All movements</option><option value="receipt">Stock received</option><option value="cut">Stock consumed (cuts)</option><option value="damage">Damaged</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <Spinner /> : data && (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date and time</th><th>Type</th><th>Product</th><th>Roll</th><th className="r">Length</th><th className="r hide-sm">Before / after</th><th className="hide-sm">Details</th></tr></thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t._id}>
                    <td className="nowrap">{dateTime(t.createdAt)}</td>
                    <td><Badge kind={KIND[t.type][0]}>{KIND[t.type][1]}</Badge></td>
                    <td><strong>{t.product?.name}</strong><small className="block">{t.product?.sku}</small></td>
                    <td className="mono">{t.rollCode}</td>
                    <td className="r">{t.type === 'receipt' ? '+' : '-'}{metres(t.length)}</td>
                    <td className="r hide-sm nowrap">{metres(t.lengthBefore)} &rarr; {metres(t.lengthAfter)}</td>
                    <td className="hide-sm">{t.type === 'receipt' ? [t.vendor?.name, t.invoiceNo].filter(Boolean).join(' / ') : [t.jobRef, t.note].filter(Boolean).join(' / ')}</td>
                  </tr>
                ))}
                {data.items.length === 0 && <tr><td colSpan={7}><Empty title="No movements match" hint="Adjust the filters or date range." /></td></tr>}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </>
  );
}
