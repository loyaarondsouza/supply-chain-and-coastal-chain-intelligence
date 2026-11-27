export const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString(36).slice(-3).toUpperCase()}`;
export const fmtNum = (n, d = 0) => Number(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: d });
export const fmtINR = (n) => '₹' + Number(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const timeAgo = (iso) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
export const addHours = (iso, h) => new Date(new Date(iso).getTime() + h * 3600e3).toISOString();
export const daysFromNow = (d) => new Date(Date.now() + d * 86400e3).toISOString();
export const toInputDate = (iso) => new Date(iso).toISOString().slice(0, 10);
