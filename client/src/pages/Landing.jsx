import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, usePageMeta } from '../lib.js';

const META = {
  home: ['Motobond Industries | Automotive Adhesive Tape Solutions', 'Automotive branding and stickering tapes for Tier 1 and Tier 2 suppliers, cut to length and tracked roll by roll.'],
  products: ['Automotive Tape Products | Motobond Industries', 'Foam, acrylic, PET, masking, reflective and heat-resistant tapes for automotive branding and stickering.'],
  industries: ['Industries We Serve | Motobond Industries', 'Adhesive tapes for exterior and interior trim, lighting, EV, body-in-white and aftermarket applications.'],
  capabilities: ['Capabilities | Motobond Industries', 'Cut-to-length service, roll-level traceability and a 200-product tape range from a vetted vendor network.'],
  contact: ['Contact Motobond Industries | Request a Quote', 'Send an enquiry to Motobond Industries for tape samples, pricing and lead times.'],
};

const PRODUCTS = [
  ['Double-sided foam and acrylic foam', 'Mounting badges, trim and body-side mouldings.', '0.4 to 3.0 mm thick'],
  ['Double-sided PET and transfer tapes', 'Thin-bond lamination of films, nameplates and sensors.', '0.05 to 0.25 mm thick'],
  ['PE foam tapes', 'Sealing, gap filling and vibration damping.', '0.5 to 3.0 mm thick'],
  ['Masking and surface protection', 'Paint masking and transit protection for finished panels.', 'Clean removal, no residue'],
  ['Reflective and pinstripe tapes', 'Visibility markings and decorative branding lines.', '3 to 60 mm widths'],
  ['Heat-resistant polyimide tapes', 'Under-bonnet and battery-pack applications.', 'Stable to 260 C'],
];
const INDUSTRIES = [
  ['Exterior trim', 'Badges, emblems, mouldings and body-side stripes.'],
  ['Interior trim', 'Dashboard, console and door-panel bonding.'],
  ['Lighting', 'Lamp housing seals and reflector mounting.'],
  ['Electric vehicles', 'Battery-pack insulation and cable fixing.'],
  ['Body-in-white', 'Paint masking and surface protection through the line.'],
  ['Aftermarket accessories', 'Decals, wraps and add-on fitments.'],
];
const CAPS = [
  ['200+ tape types', 'One catalogue covering widths from 3 mm to 60 mm across ten tape families.'],
  ['Cut to your length', 'Lengths are cut from full rolls on request, and the leftover stays tracked on its roll.'],
  ['Roll-level traceability', 'Each roll carries its own ID, vendor, purchase invoice and remaining length.'],
  ['Multi-vendor sourcing', 'The same tape can be bought from several vetted suppliers to protect lead times.'],
];

function RollGraphic() {
  return (
    <svg className="roll-art" viewBox="0 0 520 400" role="img" aria-label="A 100 metre roll after a 35 metre cut leaves 65 metres on the roll">
      <defs>
        <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="9" height="9" fill="#0A1628" /><line x1="0" y1="0" x2="0" y2="9" stroke="#F7C600" strokeWidth="3" />
        </pattern>
      </defs>
      <g transform="translate(150 150)">
        <circle r="118" fill="#F7C600" />
        {[104, 90, 76, 62, 48].map((r) => <circle key={r} r={r} fill="none" stroke="#C9A100" strokeWidth="1.5" />)}
        <circle r="36" fill="#0A1628" /><circle r="14" fill="#14233b" stroke="#2a3d5c" />
      </g>
      <g className="art-text">
        <text x="300" y="86" fill="#8EA0BA" fontSize="14">Roll MB-R000412</text>
        <text x="300" y="130" fill="#fff" fontSize="40" fontWeight="600">65 m</text>
        <text x="300" y="156" fill="#8EA0BA" fontSize="14">left on the shelf</text>
        <text x="300" y="206" fill="#fff" fontSize="22" fontWeight="600">35 m cut</text>
        <text x="300" y="228" fill="#8EA0BA" fontSize="14">recorded to the job</text>
      </g>
      <rect x="20" y="308" width="338" height="28" fill="#F7C600" rx="3" />
      <rect x="358" y="308" width="142" height="28" fill="url(#hatch)" stroke="#F7C600" strokeDasharray="5 4" rx="3" />
      {Array.from({ length: 11 }, (_, i) => <line key={i} x1={20 + i * 48} x2={20 + i * 48} y1="342" y2={i % 5 === 0 ? 358 : 350} stroke="#5E7190" />)}
      <text x="20" y="378" fill="#8EA0BA" fontSize="13">0 m</text><text x="470" y="378" fill="#8EA0BA" fontSize="13">100 m</text>
    </svg>
  );
}

function EnquiryForm() {
  const [f, setF] = useState({ name: '', email: '', phone: '', company: '', message: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ busy: false, done: false, error: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!f.name.trim()) e.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address';
    if (f.message.trim().length < 10) e.message = 'Tell us a little more (at least 10 characters)';
    setErrors(e);
    if (Object.keys(e).length) return;
    setState({ busy: true, done: false, error: '' });
    try { await api.post('/enquiries', f); setState({ busy: false, done: true, error: '' }); setF({ name: '', email: '', phone: '', company: '', message: '' }); }
    catch (err) { setState({ busy: false, done: false, error: err.message }); }
  };
  if (state.done) return <div className="enquiry done"><h3>Enquiry received</h3><p>Our sales team will reply within one working day.</p><button className="btn" onClick={() => setState({ busy: false, done: false, error: '' })}>Send another</button></div>;
  return (
    <form className="enquiry" onSubmit={submit} noValidate>
      <label className="field"><span className="field-label">Name</span><input value={f.name} onChange={set('name')} className={errors.name ? 'err' : ''} autoComplete="name" />{errors.name && <span className="field-error">{errors.name}</span>}</label>
      <label className="field"><span className="field-label">Work email</span><input type="email" value={f.email} onChange={set('email')} className={errors.email ? 'err' : ''} autoComplete="email" />{errors.email && <span className="field-error">{errors.email}</span>}</label>
      <label className="field"><span className="field-label">Company</span><input value={f.company} onChange={set('company')} autoComplete="organization" /></label>
      <label className="field"><span className="field-label">Phone</span><input value={f.phone} onChange={set('phone')} autoComplete="tel" /></label>
      <label className="field full"><span className="field-label">What do you need?</span><textarea rows="4" value={f.message} onChange={set('message')} className={errors.message ? 'err' : ''} placeholder="Tape type, width, roll or cut length, monthly volume" />{errors.message && <span className="field-error">{errors.message}</span>}</label>
      {state.error && <div className="notice bad full" role="alert">{state.error}</div>}
      <button className="btn primary full" disabled={state.busy}>{state.busy ? 'Sending...' : 'Send enquiry'}</button>
    </form>
  );
}

export default function Landing({ section }) {
  const [menu, setMenu] = useState(false);
  usePageMeta(...META[section]);
  useEffect(() => {
    if (section === 'home') window.scrollTo({ top: 0 });
    else document.getElementById(section)?.scrollIntoView();
  }, [section]);
  const nav = [['/products', 'Products'], ['/industries', 'Industries'], ['/capabilities', 'Capabilities'], ['/contact', 'Contact']];

  return (
    <div className="site">
      <header className="site-nav">
        <Link to="/" className="brand"><span className="mark" />Motobond Industries</Link>
        <button className="icon-btn menu-btn" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>&#9776;</button>
        <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}>
          {nav.map(([to, l]) => <Link key={to} to={to} className={section === to.slice(1) ? 'on' : ''}>{l}</Link>)}
          <Link to="/employee" className="btn sm">Employee portal</Link>
          <Link to="/admin" className="btn sm primary">Admin portal</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Automotive tapes, cut to length and tracked to the roll.</h1>
          <p>Motobond Industries supplies branding and stickering tapes to Tier 1 and Tier 2 automotive suppliers. Every roll we hold is known by its ID, its vendor and the metres still on it.</p>
          <div className="hero-cta"><Link to="/contact" className="btn primary lg">Request a quote</Link><Link to="/products" className="btn ghost lg">See the range</Link></div>
        </div>
        <RollGraphic />
      </section>

      <section id="products" className="block">
        <div className="block-head"><h2>Tapes for every bond on the vehicle</h2><p>Ten tape families, more than 200 sizes, all in stock as full rolls.</p></div>
        <div className="rows">
          {PRODUCTS.map(([t, d, s]) => <div className="row" key={t}><h3>{t}</h3><p>{d}</p><span>{s}</span></div>)}
        </div>
      </section>

      <section id="industries" className="block alt">
        <div className="block-head"><h2>Built for automotive supply chains</h2><p>We work with Tier 1 and Tier 2 suppliers on programmes where a missed bond means a stopped line.</p></div>
        <div className="grid3">
          {INDUSTRIES.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>

      <section id="capabilities" className="block">
        <div className="block-head"><h2>What we do differently</h2><p>Tape is cut from large rolls, so we track the part that comes back to the shelf as carefully as the part that leaves.</p></div>
        <div className="grid2">
          {CAPS.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>

      <section id="contact" className="block contact">
        <div className="block-head"><h2>Talk to our sales team</h2><p>Share the tape type, size and volume. We reply within one working day.</p>
          <dl className="details">
            <dt>Email</dt><dd><a href="mailto:sales@motobondindustries.example">sales@motobondindustries.example</a></dd>
            <dt>Phone</dt><dd><a href="tel:+914440001200">+91 44 4000 1200</a></dd>
            <dt>Address</dt><dd>Motobond Industries, Industrial Estate, Chennai, Tamil Nadu</dd>
            <dt>Hours</dt><dd>Monday to Saturday, 9:00 to 18:00</dd>
          </dl>
        </div>
        <EnquiryForm />
      </section>

      <footer className="site-foot">
        <div><strong>Motobond Industries</strong><p>Automotive adhesive tape solutions.</p></div>
        <nav>{nav.map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</nav>
        <nav><Link to="/employee">Employee portal</Link><Link to="/admin">Admin portal</Link></nav>
        <small>&copy; {new Date().getFullYear()} Motobond Industries. All rights reserved.</small>
      </footer>
    </div>
  );
}
