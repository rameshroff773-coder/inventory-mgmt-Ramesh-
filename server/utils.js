class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const rollCode = (n) => `MB-R${String(n).padStart(6, '0')}`;
module.exports = { HttpError, wrap, esc, round2, rollCode };
