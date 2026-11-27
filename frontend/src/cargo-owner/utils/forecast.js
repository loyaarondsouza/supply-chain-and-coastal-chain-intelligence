import { CATEGORIES } from '../data/constants';

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
// weekly base tons and per-period trend per category (mock history)
const PROFILE = {
  'Agricultural products': [900, 0.025], 'Food products': [700, 0.015], 'Construction materials': [1500, -0.012],
  'Industrial goods': [500, 0.004], Fertilizers: [650, -0.02], Containers: [400, 0.03], 'Other general cargo': [250, 0],
};
export const HORIZON = { weekly: 4, monthly: 3 };
const N = 12;

function history(category, period) {
  const [base, trend] = PROFILE[category];
  const r = mulberry(hash(category + period));
  const scale = period === 'weekly' ? 1 : 4.3;
  const now = new Date();
  return Array.from({ length: N }, (_, i) => {
    const back = N - i;
    const d = new Date(now);
    if (period === 'weekly') d.setDate(d.getDate() - back * 7); else { d.setDate(1); d.setMonth(d.getMonth() - back); }
    return { date: d.toISOString(), actual: Math.round(base * scale * (1 + trend * i) * (1 + (r() - 0.5) * 0.2)) };
  });
}

function regress(ys) {
  const n = ys.length, xm = (n - 1) / 2, ym = ys.reduce((a, b) => a + b, 0) / n;
  const slope = ys.reduce((s, y, i) => s + (i - xm) * (y - ym), 0) / ys.reduce((s, _, i) => s + (i - xm) ** 2, 0);
  return (x) => ym + slope * (x - xm);
}

export function buildForecast(category, period) {
  const cats = category === 'All categories' ? CATEGORIES : [category];
  const hist = cats.map((c) => history(c, period));
  const merged = hist[0].map((p, i) => ({ date: p.date, actual: hist.reduce((t, h) => t + h[i].actual, 0) }));
  const f = regress(merged.map((m) => m.actual));
  const label = (iso) => new Date(iso).toLocaleDateString('en-IN', period === 'weekly' ? { day: '2-digit', month: 'short' } : { month: 'short', year: '2-digit' });
  const rows = merged.map((m, i) => ({ date: m.date, label: label(m.date), actual: m.actual, predicted: Math.max(0, Math.round(f(i))) }));
  for (let k = 0; k < HORIZON[period]; k++) {
    const d = new Date(merged[N - 1].date);
    if (period === 'weekly') d.setDate(d.getDate() + 7 * (k + 1)); else d.setMonth(d.getMonth() + k + 1);
    rows.push({ date: d.toISOString(), label: label(d.toISOString()), predicted: Math.max(0, Math.round(f(N + k))), future: true });
  }
  return rows;
}

export function categoryTrends(period) {
  return CATEGORIES.map((c) => {
    const rows = buildForecast(c, period), h = HORIZON[period];
    const last = rows.filter((r) => !r.future).slice(-h).reduce((t, r) => t + r.actual, 0) / h;
    const next = rows.filter((r) => r.future).reduce((t, r) => t + r.predicted, 0) / h;
    const pct = ((next - last) / last) * 100;
    return { category: c, last: Math.round(last), next: Math.round(next), pct, direction: pct > 2 ? 'Increasing' : pct < -2 ? 'Decreasing' : 'Stable' };
  });
}
