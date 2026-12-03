// Seeds 200 tape products, 6 vendors, rolls, receipts, cuts and a few damaged rolls.
require('dotenv').config();
const mongoose = require('mongoose');
const { Product, Vendor, Roll, Transaction, Counter, Enquiry } = require('./models');
const { round2, rollCode } = require('./utils');

let s = 20260;
const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

const CATS = [
  { name: 'Double-Sided Foam Tape', code: 'DSF', th: [0.8, 1.0, 1.5, 2.0], base: 6 },
  { name: 'Acrylic Foam Mounting Tape', code: 'AFM', th: [0.4, 0.64, 1.0, 1.1], base: 14 },
  { name: 'Double-Sided PET Tape', code: 'DPT', th: [0.1, 0.15, 0.2, 0.25], base: 4 },
  { name: 'PE Foam Tape', code: 'PEF', th: [0.5, 1.0, 2.0, 3.0], base: 5 },
  { name: 'Masking Tape', code: 'MSK', th: [0.12, 0.15, 0.18], base: 2.5 },
  { name: 'Surface Protection Film Tape', code: 'SPF', th: [0.05, 0.07, 0.1], base: 3 },
  { name: 'Reflective Tape', code: 'RFL', th: [0.25, 0.3, 0.4], base: 11 },
  { name: 'Heat Resistant Polyimide Tape', code: 'HRP', th: [0.05, 0.06, 0.08], base: 18 },
  { name: 'Transfer Adhesive Tape', code: 'TAT', th: [0.05, 0.1, 0.13], base: 6 },
  { name: 'Pinstripe Decorative Tape', code: 'PST', th: [0.08, 0.1, 0.12], base: 4 },
];
const WIDTHS = [3, 5, 6, 8, 9, 10, 12, 15, 18, 19, 20, 24, 25, 30, 32, 38, 40, 45, 50, 60];
const BRANDS = ['BondTech', 'AdheraPro', 'Nexora', 'Stickwell', 'TapeCraft'];
const VENDORS = [
  ['Precision Adhesives Pvt Ltd', 'Karthik Subramanian', 'sales@precisionadhesives.example', '+91 44 4012 8800', 'Ambattur Industrial Estate, Chennai'],
  ['Southern Tapes & Films', 'Meena Rajan', 'orders@southerntapes.example', '+91 422 255 1190', 'Peelamedu, Coimbatore'],
  ['Vertex Bonding Solutions', 'Arun Prakash', 'arun@vertexbonding.example', '+91 80 4123 7721', 'Peenya, Bengaluru'],
  ['Zenith Industrial Supplies', 'Farhan Sheikh', 'farhan@zenithsupplies.example', '+91 22 6677 4410', 'Bhiwandi, Maharashtra'],
  ['Coromandel Polymers', 'Lakshmi Narayanan', 'lakshmi@coromandelpolymers.example', '+91 44 2499 3305', 'Guindy, Chennai'],
  ['Pinnacle Tape Imports', 'Rohit Mehta', 'rohit@pinnacletapes.example', '+91 11 4155 9020', 'Okhla Phase II, New Delhi'],
];
const JOBS = ['Door-edge branding', 'Bumper badge mounting', 'Fender stripe', 'Dashboard trim', 'Mirror cap decal', 'Tier-1 sample batch', 'Wheel-arch protection'];
const daysAgo = (d) => new Date(Date.now() - d * 864e5 - rnd() * 864e5);

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/motobond_inventory');
  await Promise.all([Product, Vendor, Roll, Transaction, Counter, Enquiry].map((m) => m.deleteMany({})));
  const vendors = await Vendor.insertMany(VENDORS.map(([name, contactPerson, email, phone, address]) => ({ name, contactPerson, email, phone, address })));

  const products = [];
  for (let i = 0; i < 200; i++) {
    const cat = CATS[i % 10];
    const width = WIDTHS[Math.floor(i / 10)];
    const th = cat.th[Math.floor(i / 10) % cat.th.length];
    const purchase = round2(cat.base * (0.4 + (width / 25) * 0.6) * (0.85 + rnd() * 0.3));
    products.push({
      name: `${cat.name} ${width}mm x ${th}mm`, sku: `MB-${cat.code}-${String(i + 1).padStart(3, '0')}`, category: cat.name,
      widthMm: width, thicknessMm: th, brand: BRANDS[i % 5], standardRollLength: pick([25, 33, 50, 66, 100]),
      purchasePrice: purchase, sellingPrice: round2(purchase * (1.25 + rnd() * 0.15)), minStock: 0,
    });
  }
  const created = await Product.insertMany(products);

  let seq = 0;
  const rolls = [];
  const txs = [];
  for (const [i, p] of created.entries()) {
    const n = pick([2, 3, 4, 5, 6]);
    let total = 0;
    for (let k = 0; k < n; k++) {
      const v = pick(vendors);
      const when = daysAgo(20 + rnd() * 50);
      const roll = { _id: new mongoose.Types.ObjectId(), rollCode: rollCode(++seq), product: p._id, vendor: v._id, originalLength: p.standardRollLength, remaining: p.standardRollLength, unitPrice: round2(p.purchasePrice * (0.95 + rnd() * 0.1)), invoiceNo: `INV-${2400 + Math.floor(rnd() * 900)}`, receivedAt: when };
      txs.push({ type: 'receipt', product: p._id, roll: roll._id, rollCode: roll.rollCode, vendor: v._id, length: roll.originalLength, lengthBefore: 0, lengthAfter: roll.originalLength, unitPrice: roll.unitPrice, invoiceNo: roll.invoiceNo, createdAt: when });
      if (rnd() < 0.6) {
        const cut = round2(p.standardRollLength * (0.1 + rnd() * 0.6));
        roll.remaining = round2(roll.originalLength - cut);
        txs.push({ type: 'cut', product: p._id, roll: roll._id, rollCode: roll.rollCode, length: cut, lengthBefore: roll.originalLength, lengthAfter: roll.remaining, jobRef: pick(JOBS), createdAt: daysAgo(rnd() * 19) });
      }
      if (i % 37 === 0 && k === 0) {
        txs.push({ type: 'damage', product: p._id, roll: roll._id, rollCode: roll.rollCode, length: roll.remaining, lengthBefore: roll.remaining, lengthAfter: 0, note: 'Water damage in storage', createdAt: daysAgo(5) });
        roll.status = 'damaged';
      } else total += roll.remaining;
      rolls.push(roll);
    }
    // ~1 in 8 products is deliberately set below its minimum so the low-stock alert has data
    await Product.updateOne({ _id: p._id }, { minStock: i % 8 === 3 ? Math.ceil(total * 1.4) + 15 : Math.floor(total * 0.5) });
  }
  await Roll.insertMany(rolls);
  await Transaction.insertMany(txs);
  await Counter.create({ _id: 'roll', seq });
  console.log(`Seeded ${created.length} products, ${vendors.length} vendors, ${rolls.length} rolls, ${txs.length} transactions`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
