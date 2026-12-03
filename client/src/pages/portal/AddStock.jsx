import { useState } from 'react';
import { api, useFetch, metres, inr } from '../../lib.js';
import { PageHeader, Field, ProductPicker, useToast } from '../../components/ui.jsx';

const today = () => new Date().toISOString().slice(0, 10);
const blank = { product: null, vendor: '', rolls: '1', length: '', price: '', invoiceNo: '', purchaseDate: today(), note: '' };

export default function AddStock() {
  const toast = useToast();
  const vendors = useFetch('/vendors?active=true');
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pickProduct = (p) => setF({ ...f, product: p, length: p ? String(p.standardRollLength) : '', price: p ? String(p.purchasePrice) : '' });

  const validate = () => {
    const e = {};
    if (!f.product) e.product = 'Select a product';
    if (!f.vendor) e.vendor = 'Select a vendor';
    if (!Number.isInteger(Number(f.rolls)) || Number(f.rolls) < 1 || Number(f.rolls) > 500) e.rolls = 'Enter a whole number from 1 to 500';
    if (!(Number(f.length) > 0)) e.length = 'Enter a length greater than 0';
    if (f.price !== '' && !(Number(f.price) >= 0)) e.price = 'Price cannot be negative';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await api.post('/stock', {
        product: f.product._id, vendor: f.vendor, rolls: Number(f.rolls), lengthPerRoll: Number(f.length),
        unitPrice: f.price, invoiceNo: f.invoiceNo, purchaseDate: f.purchaseDate, note: f.note,
      });
      toast(`Received ${r.rolls.length} roll${r.rolls.length > 1 ? 's' : ''} (${metres(r.totalLength)}): ${r.rolls[0]}${r.rolls.length > 1 ? ` to ${r.rolls[r.rolls.length - 1]}` : ''}`);
      setF({ ...blank, purchaseDate: today() });
    } catch (err) { toast(err.message, 'bad'); }
    setBusy(false);
  };

  const total = Number(f.rolls) * Number(f.length) || 0;
  const cost = total * (f.price === '' ? f.product?.purchasePrice || 0 : Number(f.price));

  return (
    <>
      <PageHeader title="Add stock" sub="Record a delivery. Every roll gets its own ID and starts at the full length." />
      <form className="panel form-grid" onSubmit={submit} noValidate>
        <div className="span2"><Field label="Product" error={errors.product}><ProductPicker value={f.product} onChange={pickProduct} error={errors.product} /></Field></div>
        <Field label="Vendor" error={errors.vendor}>
          <select value={f.vendor} onChange={set('vendor')} className={errors.vendor ? 'err' : ''}>
            <option value="">Select vendor</option>
            {(vendors.data || []).map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
          </select>
        </Field>
        <Field label="Invoice / PO number"><input value={f.invoiceNo} onChange={set('invoiceNo')} placeholder="e.g. INV-2481" /></Field>
        <Field label="Number of rolls" error={errors.rolls}><input type="number" min="1" max="500" value={f.rolls} onChange={set('rolls')} className={errors.rolls ? 'err' : ''} /></Field>
        <Field label="Length per roll (m)" error={errors.length} hint={f.product ? `Standard roll: ${f.product.standardRollLength} m` : ''}>
          <input type="number" min="0" step="0.01" value={f.length} onChange={set('length')} className={errors.length ? 'err' : ''} />
        </Field>
        <Field label="Price per metre (INR)" error={errors.price} hint={f.product ? `Catalogue price: ${inr(f.product.purchasePrice)}` : ''}>
          <input type="number" min="0" step="0.01" value={f.price} onChange={set('price')} className={errors.price ? 'err' : ''} />
        </Field>
        <Field label="Purchase date"><input type="date" value={f.purchaseDate} max={today()} onChange={set('purchaseDate')} /></Field>
        <div className="span2"><Field label="Notes (optional)"><input value={f.note} onChange={set('note')} maxLength={200} /></Field></div>
        <div className="span2 summary">
          <span>{total > 0 ? `${metres(total)} in ${Number(f.rolls) || 0} roll(s) · ${inr(cost)}` : 'Enter rolls and length to see the total'}</span>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving...' : 'Receive stock'}</button>
        </div>
      </form>
    </>
  );
}
