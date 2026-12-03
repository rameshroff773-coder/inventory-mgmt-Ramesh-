const mongoose = require('mongoose');
const { Schema } = mongoose;
const ref = (name, extra = {}) => ({ type: Schema.Types.ObjectId, ref: name, ...extra });

const Product = mongoose.model('Product', new Schema({
  name: { type: String, required: [true, 'Product name is required'], trim: true },
  sku: { type: String, required: [true, 'SKU is required'], unique: true, uppercase: true, trim: true },
  category: { type: String, required: [true, 'Category is required'], trim: true },
  widthMm: { type: Number, required: [true, 'Width is required'], min: [1, 'Width must be at least 1 mm'] },
  thicknessMm: { type: Number, required: [true, 'Thickness is required'], min: [0.01, 'Thickness must be positive'] },
  brand: { type: String, required: [true, 'Brand is required'], trim: true },
  standardRollLength: { type: Number, required: [true, 'Standard roll length is required'], min: [1, 'Roll length must be at least 1 m'] },
  purchasePrice: { type: Number, required: [true, 'Purchase price is required'], min: 0 }, // INR per metre
  sellingPrice: { type: Number, required: [true, 'Selling price is required'], min: 0 },    // INR per metre
  minStock: { type: Number, default: 0, min: 0 },                                            // metres
  active: { type: Boolean, default: true },
}, { timestamps: true }));

const Vendor = mongoose.model('Vendor', new Schema({
  name: { type: String, required: [true, 'Vendor name is required'], unique: true, trim: true },
  contactPerson: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  active: { type: Boolean, default: true },
}, { timestamps: true }));

// One document per physical roll; `remaining` is tracked individually.
const rollSchema = new Schema({
  rollCode: { type: String, required: true, unique: true },
  product: ref('Product', { required: true, index: true }),
  vendor: ref('Vendor', { required: true }),
  originalLength: { type: Number, required: true, min: 0.01 },
  remaining: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 }, // INR per metre, as bought
  invoiceNo: String,
  receivedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['available', 'depleted', 'damaged'], default: 'available' },
}, { timestamps: true });
rollSchema.index({ product: 1, status: 1 });
const Roll = mongoose.model('Roll', rollSchema);

// Immutable ledger of every receipt, cut and damage adjustment.
const txSchema = new Schema({
  type: { type: String, enum: ['receipt', 'cut', 'damage'], required: true },
  product: ref('Product', { required: true }),
  roll: ref('Roll', { required: true }),
  rollCode: { type: String, required: true },
  vendor: ref('Vendor'),
  length: { type: Number, required: true },      // metres moved (+ received, - cut/lost shown as positive qty)
  lengthBefore: Number,
  lengthAfter: Number,
  unitPrice: Number,
  invoiceNo: String,
  jobRef: String,
  note: String,
}, { timestamps: { createdAt: true, updatedAt: false } });
txSchema.index({ createdAt: -1 });
const Transaction = mongoose.model('Transaction', txSchema);

const Enquiry = mongoose.model('Enquiry', new Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  email: { type: String, required: [true, 'Email is required'], trim: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  phone: { type: String, trim: true },
  company: { type: String, trim: true },
  message: { type: String, required: [true, 'Message is required'], minlength: [10, 'Message must be at least 10 characters'], maxlength: 2000 },
}, { timestamps: true }));

const Counter = mongoose.model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }));

module.exports = { Product, Vendor, Roll, Transaction, Enquiry, Counter };
