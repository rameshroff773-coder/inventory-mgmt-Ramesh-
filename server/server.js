require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use('/api', require('./routes'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found' }));

// Serve the built React app in production (npm run build in /client)
const dist = path.join(__dirname, '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '7d', index: false }));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join('. ') });
  if (err.code === 11000) return res.status(409).json({ message: `Duplicate value for ${Object.keys(err.keyPattern || {}).join(', ') || 'a unique field'}` });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid value supplied' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/motobond_inventory')
  .then(() => app.listen(PORT, () => console.log(`Motobond API running on http://localhost:${PORT}`)))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
