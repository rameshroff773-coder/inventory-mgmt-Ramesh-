const router = require('express').Router();
const mongoose = require('mongoose');
const { Product, Vendor, Roll, Transaction, Enquiry, Counter } = require('./models');
const { wrap, HttpError, esc, round2, rollCode } = require('./utils');

const oid = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid id');
  return new mongoose.Types.ObjectId(id);
};
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const PRODUCT_FIELDS = ['name', 'sku', 'category', 'widthMm', 'thicknessMm', 'brand', 'standardRollLength', 'purchasePrice', 'sellingPrice', 'minStock'];
const VENDOR_FIELDS = ['name', 'contactPerson', 'email', 'phone', 'address'];
const AVAILABLE = { status: 'available', remaining: { $gt: 0 } };

// ---- helpers ---------------------------------------------------------------
async function stockMap() {
  const rows = await Roll.aggregate([
    { $match: AVAILABLE },
    { $group: { _id: '$product', rolls: { $sum: 1 }, length: { $sum: '$remaining' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), { rolls: r.rolls, length: round2(r.length) }]));
}
const withStock = (p, map) => {
  const s = map.get(String(p._id)) || { rolls: 0, length: 0 };
  return { ...p, rollCount: s.rolls, totalLength: s.length, lowStock: p.active && s.length < p.minStock };
};

// ---- products --------------------------------------------------------------
router.get('/products/categories', wrap(async (req, res) => res.json(await Product.distinct('category'))));

router.get('/products', wrap(async (req, res) => {
  const { search, category, active = 'true', lowStock } = req.query;
  const f = {};
  if (active !== 'all') f.active = active === 'true';
  if (category) f.category = category;
  if (search) {
    const r = new RegExp(esc(search), 'i');
    f.$or = [{ name: r }, { sku: r }, { brand: r }];
  }
  const map = await stockMap();
  let items = (await Product.find(f).sort('name').lean()).map((p) => withStock(p, map));
  if (lowStock === 'true') items = items.filter((p) => p.lowStock);
  res.json(items);
}));

router.get('/products/:id', wrap(async (req, res) => {
  const p = await Product.findById(oid(req.params.id)).lean();
  if (!p) throw new HttpError(404, 'Product not found');
  res.json(withStock(p, await stockMap()));
}));

router.post('/products', wrap(async (req, res) => {
  res.status(201).json(await Product.create(pick(req.body, PRODUCT_FIELDS)));
}));

router.put('/products/:id', wrap(async (req, res) => {
  const p = await Product.findByIdAndUpdate(oid(req.params.id), pick(req.body, PRODUCT_FIELDS), { new: true, runValidators: true });
  if (!p) throw new HttpError(404, 'Product not found');
  res.json(p);
}));

router.patch('/products/:id/active', wrap(async (req, res) => {
  const p = await Product.findByIdAndUpdate(oid(req.params.id), { active: !!req.body.active }, { new: true });
  if (!p) throw new HttpError(404, 'Product not found');
  res.json(p);
}));

// ---- rolls -----------------------------------------------------------------
router.get('/rolls', wrap(async (req, res) => {
  const f = { status: req.query.status || 'available' };
  if (req.query.product) f.product = oid(req.query.product);
  if (f.status === 'available') f.remaining = { $gt: 0 };
  res.json(await Roll.find(f).sort('receivedAt rollCode').populate('vendor', 'name').lean());
}));

router.post('/rolls/:id/damage', wrap(async (req, res) => {
  const before = await Roll.findOneAndUpdate({ _id: oid(req.params.id), status: 'available' }, { status: 'damaged' }, { new: false });
  if (!before) throw new HttpError(409, 'Only available rolls can be marked damaged');
  await Transaction.create({
    type: 'damage', product: before.product, roll: before._id, rollCode: before.rollCode, vendor: before.vendor,
    length: before.remaining, lengthBefore: before.remaining, lengthAfter: 0, note: req.body.note || 'Marked damaged / unusable',
  });
  res.json({ ok: true });
}));

// ---- stock receipt ---------------------------------------------------------
router.post('/stock', wrap(async (req, res) => {
  const { product, vendor, rolls, lengthPerRoll, unitPrice, invoiceNo, purchaseDate, note } = req.body;
  const n = Number(rolls);
  const len = round2(lengthPerRoll);
  if (!Number.isInteger(n) || n < 1 || n > 500) throw new HttpError(400, 'Number of rolls must be a whole number between 1 and 500');
  if (!(len > 0)) throw new HttpError(400, 'Length per roll must be greater than 0');
  if (!mongoose.isValidObjectId(product) || !mongoose.isValidObjectId(vendor)) throw new HttpError(400, 'Select a product and a vendor');
  const [p, v] = await Promise.all([Product.findById(product), Vendor.findById(vendor)]);
  if (!p || !p.active) throw new HttpError(400, 'Select an active product');
  if (!v || !v.active) throw new HttpError(400, 'Select an active vendor');
  const price = unitPrice === '' || unitPrice == null ? p.purchasePrice : Number(unitPrice);
  if (!(price >= 0)) throw new HttpError(400, 'Price per metre must be 0 or more');
  const date = purchaseDate ? new Date(purchaseDate) : new Date();
  if (isNaN(date)) throw new HttpError(400, 'Invalid purchase date');

  const c = await Counter.findOneAndUpdate({ _id: 'roll' }, { $inc: { seq: n } }, { new: true, upsert: true });
  const start = c.seq - n + 1;
  const created = await Roll.insertMany(Array.from({ length: n }, (_, i) => ({
    rollCode: rollCode(start + i), product: p._id, vendor: v._id, originalLength: len, remaining: len,
    unitPrice: price, invoiceNo, receivedAt: date,
  })));
  await Transaction.insertMany(created.map((r) => ({
    type: 'receipt', product: p._id, roll: r._id, rollCode: r.rollCode, vendor: v._id, length: len,
    lengthBefore: 0, lengthAfter: len, unitPrice: price, invoiceNo, note,
  })));
  res.status(201).json({ rolls: created.map((r) => r.rollCode), totalLength: round2(n * len) });
}));

// ---- cutting ---------------------------------------------------------------
router.post('/cut', wrap(async (req, res) => {
  const { roll, length, jobRef, note } = req.body;
  const len = round2(length);
  if (!(len > 0)) throw new HttpError(400, 'Cutting length must be greater than 0');
  const id = oid(roll);
  // Atomic guard: the update only matches if the roll still has enough tape, so concurrent cuts can't overdraw it.
  const before = await Roll.findOneAndUpdate(
    { _id: id, status: 'available', remaining: { $gte: len } }, { $inc: { remaining: -len } }, { new: false });
  if (!before) {
    const r = await Roll.findById(id);
    if (!r) throw new HttpError(404, 'Roll not found');
    if (r.status !== 'available') throw new HttpError(409, `Roll ${r.rollCode} is ${r.status} and cannot be cut`);
    throw new HttpError(409, `Cannot cut ${len} m: roll ${r.rollCode} has only ${r.remaining} m left`);
  }
  const remaining = round2(before.remaining - len);
  const status = remaining <= 0 ? 'depleted' : 'available';
  await Roll.updateOne({ _id: id }, { $set: { remaining, status } });
  await Transaction.create({
    type: 'cut', product: before.product, roll: id, rollCode: before.rollCode, length: len,
    lengthBefore: before.remaining, lengthAfter: remaining, jobRef, note,
  });
  res.json({ rollCode: before.rollCode, remaining, status });
}));

// ---- history ---------------------------------------------------------------
router.get('/transactions', wrap(async (req, res) => {
  const { type, q, from, to } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 25);
  const f = {};
  if (type) f.type = type;
  if (from || to) {
    f.createdAt = {};
    if (from) f.createdAt.$gte = new Date(from);
    if (to) f.createdAt.$lte = new Date(`${to}T23:59:59.999`);
  }
  if (q) {
    const r = new RegExp(esc(q), 'i');
    const ids = await Product.find({ $or: [{ name: r }, { sku: r }] }).distinct('_id');
    f.$or = [{ rollCode: r }, { product: { $in: ids } }];
  }
  const [items, total] = await Promise.all([
    Transaction.find(f).sort('-createdAt').skip((page - 1) * limit).limit(limit)
      .populate('product', 'name sku').populate('vendor', 'name').lean(),
    Transaction.countDocuments(f),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

// ---- vendors ---------------------------------------------------------------
router.get('/vendors', wrap(async (req, res) => {
  const f = {};
  if (req.query.active === 'true') f.active = true;
  if (req.query.search) f.name = new RegExp(esc(req.query.search), 'i');
  const [vendors, agg] = await Promise.all([
    Vendor.find(f).sort('name').lean(),
    Roll.aggregate([{ $group: { _id: '$vendor', rolls: { $sum: 1 }, spend: { $sum: { $multiply: ['$originalLength', '$unitPrice'] } } } }]),
  ]);
  const m = new Map(agg.map((a) => [String(a._id), a]));
  res.json(vendors.map((v) => ({ ...v, rollsPurchased: m.get(String(v._id))?.rolls || 0, totalSpend: round2(m.get(String(v._id))?.spend || 0) })));
}));

router.post('/vendors', wrap(async (req, res) => res.status(201).json(await Vendor.create(pick(req.body, VENDOR_FIELDS)))));

router.put('/vendors/:id', wrap(async (req, res) => {
  const v = await Vendor.findByIdAndUpdate(oid(req.params.id), pick(req.body, VENDOR_FIELDS), { new: true, runValidators: true });
  if (!v) throw new HttpError(404, 'Vendor not found');
  res.json(v);
}));

router.patch('/vendors/:id/active', wrap(async (req, res) => {
  const v = await Vendor.findByIdAndUpdate(oid(req.params.id), { active: !!req.body.active }, { new: true });
  if (!v) throw new HttpError(404, 'Vendor not found');
  res.json(v);
}));

router.get('/vendors/:id/history', wrap(async (req, res) => {
  const id = oid(req.params.id);
  const vendor = await Vendor.findById(id).lean();
  if (!vendor) throw new HttpError(404, 'Vendor not found');
  const [products, purchases] = await Promise.all([
    Roll.aggregate([
      { $match: { vendor: id } },
      { $group: { _id: '$product', rolls: { $sum: 1 }, metres: { $sum: '$originalLength' }, spend: { $sum: { $multiply: ['$originalLength', '$unitPrice'] } }, last: { $max: '$receivedAt' } } },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'p' } },
      { $unwind: '$p' },
      { $project: { name: '$p.name', sku: '$p.sku', rolls: 1, metres: 1, spend: 1, last: 1 } },
      { $sort: { last: -1 } },
    ]),
    Transaction.find({ vendor: id, type: 'receipt' }).sort('-createdAt').limit(100).populate('product', 'name sku').lean(),
  ]);
  res.json({ vendor, products, purchases });
}));

// ---- dashboard -------------------------------------------------------------
router.get('/dashboard', wrap(async (req, res) => {
  const [totalProducts, [agg], map, recent, damaged] = await Promise.all([
    Product.countDocuments({ active: true }),
    Roll.aggregate([{ $match: AVAILABLE }, { $group: { _id: null, rolls: { $sum: 1 }, length: { $sum: '$remaining' }, value: { $sum: { $multiply: ['$remaining', '$unitPrice'] } } } }]),
    stockMap(),
    Transaction.find().sort('-createdAt').limit(8).populate('product', 'name sku').lean(),
    Roll.countDocuments({ status: 'damaged' }),
  ]);
  const lowStock = (await Product.find({ active: true }).lean())
    .map((p) => withStock(p, map)).filter((p) => p.lowStock)
    .sort((a, b) => a.totalLength / (a.minStock || 1) - b.totalLength / (b.minStock || 1));
  res.json({
    totalProducts, totalRolls: agg?.rolls || 0, totalLength: round2(agg?.length || 0), totalValue: round2(agg?.value || 0),
    damagedRolls: damaged, lowStock, recent,
  });
}));

// ---- website enquiries -----------------------------------------------------
router.post('/enquiries', wrap(async (req, res) => {
  await Enquiry.create(pick(req.body, ['name', 'email', 'phone', 'company', 'message']));
  res.status(201).json({ ok: true });
}));

module.exports = router;
