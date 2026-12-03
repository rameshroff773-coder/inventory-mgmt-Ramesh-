import { useState } from 'react';
import { api, useFetch, metres } from '../../lib.js';
import { PageHeader, Field, ProductPicker, Bar, Spinner, Empty, ErrorBox, useToast } from '../../components/ui.jsx';

export default function Cut() {
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [rollId, setRollId] = useState('');
  const [length, setLength] = useState('');
  const [jobRef, setJobRef] = useState('');
  const [busy, setBusy] = useState(false);
  const rolls = useFetch(product ? `/rolls?product=${product._id}` : null);

  const roll = rolls.data?.find((r) => r._id === rollId);
  const len = Number(length);
  const remaining = roll ? Math.round((roll.remaining - len) * 100) / 100 : null;
  const tooLong = roll && len > roll.remaining;
  const problem = !roll ? 'Select a roll' : !(len > 0) ? 'Enter a cutting length' : tooLong ? `Only ${metres(roll.remaining)} left on this roll` : '';

  const choose = (p) => { setProduct(p); setRollId(''); setLength(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (problem) return;
    setBusy(true);
    try {
      const r = await api.post('/cut', { roll: rollId, length: len, jobRef });
      toast(`Cut ${metres(len)} from ${r.rollCode}. ${r.status === 'depleted' ? 'Roll fully used.' : `${metres(r.remaining)} left on the shelf.`}`);
      setLength(''); setJobRef(''); setRollId('');
      rolls.reload();
    } catch (err) { toast(err.message, 'bad'); rolls.reload(); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Cut tape" sub="Choose the roll you are cutting from. The leftover length stays on that roll." />
      <form className="panel" onSubmit={submit} noValidate>
        <Field label="Product"><ProductPicker value={product} onChange={choose} /></Field>
        {product && (
          <>
            <div className="field-label" style={{ marginTop: 18 }}>Available rolls</div>
            {rolls.loading && !rolls.data ? <Spinner /> : rolls.error ? <ErrorBox message={rolls.error} onRetry={rolls.reload} /> : rolls.data.length === 0 ? (
              <Empty title="No rolls available for this product" hint="Receive stock first, or pick another product." />
            ) : (
              <div className="roll-choices" role="radiogroup">
                {rolls.data.map((r) => (
                  <button type="button" role="radio" aria-checked={rollId === r._id} key={r._id} className={`roll-choice ${rollId === r._id ? 'on' : ''}`} onClick={() => setRollId(r._id)}>
                    <strong>{r.rollCode}</strong>
                    <span>{metres(r.remaining)} left</span>
                    <Bar value={r.remaining} max={r.originalLength} />
                    <small>of {metres(r.originalLength)}</small>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {roll && (
          <div className="form-grid" style={{ marginTop: 18 }}>
            <Field label="Length to cut (m)" error={tooLong ? problem : ''}>
              <input type="number" min="0" step="0.01" value={length} onChange={(e) => setLength(e.target.value)} className={tooLong ? 'err' : ''} autoFocus />
              <button type="button" className="link-btn" onClick={() => setLength(String(roll.remaining))}>Use the whole roll ({metres(roll.remaining)})</button>
            </Field>
            <Field label="Job / order reference (optional)"><input value={jobRef} onChange={(e) => setJobRef(e.target.value)} placeholder="e.g. Door-edge branding" maxLength={80} /></Field>
            <div className="span2 calc">
              <div><small>Before</small><strong>{metres(roll.remaining)}</strong></div>
              <div><small>Cutting</small><strong>{len > 0 ? `- ${metres(len)}` : '-'}</strong></div>
              <div className={tooLong ? 'bad-text' : ''}><small>Remaining on roll</small><strong>{len > 0 && !tooLong ? metres(remaining) : '-'}</strong></div>
              <button className="btn primary" disabled={busy || !!problem}>{busy ? 'Saving...' : 'Record cut'}</button>
            </div>
          </div>
        )}
      </form>
    </>
  );
}
