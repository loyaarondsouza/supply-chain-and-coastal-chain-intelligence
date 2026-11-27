export const HOUR = 3600e3;
export const DAY = 24 * HOUR;
const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const num = (v) => nf.format(Math.round(v || 0));
export const tonnes = (v) => `${num(v)} t`;
export const compact = (v) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v || 0);
export const pct = (v) => `${Math.round(v || 0)}%`;
export const dateTime = (v) => (v ? new Date(v).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const dateOnly = (v) => (v ? new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const shortDate = (v) => new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
/** Local calendar date as YYYY-MM-DD (toISOString would shift the day east of UTC). */
export const dayKey = (v) => { const d = new Date(v); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const toLocalInput = (v) => { const d = new Date(v); return `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const sum = (list, f = (x) => x) => list.reduce((a, x) => a + (f(x) || 0), 0);
export const avg = (list, f = (x) => x) => (list.length ? sum(list, f) / list.length : 0);
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
