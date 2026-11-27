import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { api } from '../services/api'
import { buildRoutes } from '../data/geo'
const csv = (cols, rows) => [cols, ...rows].map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
export default function Reports() {
  const [d, setD] = useState(null), [tab, setTab] = useState('Fleet utilization'), [q, setQ] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState(''), [sk, setSk] = useState({ i: -1, dir: 1 })
  useEffect(() => { Promise.all([api.getVessels(), api.getVoyages(), api.getCargo()]).then(([vs, vy, cg]) => setD({ vs, vy, cg })) }, [])
  if (!d) return <p className="text-muted">Preparing reports…</p>
  const { vs, vy, cg } = d, today = new Date().toISOString().slice(0, 10), r0 = (v) => buildRoutes(v.from, v.to)[0]
  const diff = (a, b) => Math.round((new Date(a) - new Date(b)) / 864e5), days = (a, b) => Math.max(0, Math.round((new Date(a) - new Date(b)) / 864e5))
  const reports = {
    'Fleet utilization': [['Vessel', 'Type', 'Capacity (t)', 'Booked (t)', 'Utilization (%)'], vs.map(v => { const b = cg.filter(c => c.vessel === v.name && c.cargoStatus !== 'Delivered').reduce((s, c) => s + c.qty, 0); return [v.name, v.type, v.capacity, b, Math.round(b / v.capacity * 100)] })],
    'Voyage performance': [['Voyage', 'Vessel', 'From', 'To', 'Status', 'ETA', 'Distance (nm)', 'Duration (h)'], vy.map(v => [v.id, v.vessel, v.from, v.to, v.status, v.eta, r0(v)?.dist, r0(v)?.hours]), 5],
    'Arrival performance': [['Voyage', 'Vessel', 'Route', 'Planned arrival', 'Actual arrival', 'Variance (days)', 'Result'], vy.map(v => { const a = v.actualArrival, late = v.status !== 'Cancelled' && !a && v.eta < today, dv = a ? diff(a, v.eta) : late ? diff(today, v.eta) : ''
      return [v.id, v.vessel, `${v.from} to ${v.to}`, v.eta, a || 'Pending', dv, a ? (dv <= 0 ? 'On time' : 'Late') : v.status === 'Cancelled' ? 'Cancelled' : late ? 'Overdue' : 'In progress'] }), 3],
    'Cargo transportation': [['Cargo', 'Owner', 'Category', 'Quantity (t)', 'Vessel', 'Status', 'Progress (%)', 'Transport date'], cg.map(c => [c.id, c.owner, c.category, c.qty, c.vessel, c.cargoStatus, c.progress, c.date]), 7],
    'Delays': [['Reference', 'Type', 'Detail', 'Days late', 'Due date'], [...vy.filter(v => v.status === 'Delayed').map(v => [v.id, 'Voyage', `${v.vessel}: ${v.from} to ${v.to}`, days(today, v.eta), v.eta]), ...cg.filter(c => c.cargoStatus !== 'Delivered' && c.date < today).map(c => [c.id, 'Shipment', `${c.owner} on ${c.vessel}`, days(today, c.date), c.date])], 4],
    'Transportation cost': [['Voyage', 'Route', 'Distance (nm)', 'Estimated cost (USD)', 'ETA'], vy.map(v => [v.id, `${v.from} to ${v.to}`, r0(v)?.dist, r0(v)?.cost, v.eta]), 4],
    'Vessel history': [['Vessel', 'Voyages', 'Completed', 'Cancelled', 'Latest voyage'], vs.map(v => { const l = vy.filter(x => x.vessel === v.name); return [v.name, l.length, l.filter(x => x.status === 'Completed').length, l.filter(x => x.status === 'Cancelled').length, l[0]?.id || 'None'] })]
  }
  const [cols, all, di = -1] = reports[tab], filtered = all.filter(r => r.join(' ').toLowerCase().includes(q.toLowerCase()) && (di < 0 || ((!from || r[di] >= from) && (!to || r[di] <= to))))
  const rows = sk.i < 0 ? filtered : [...filtered].sort((a, b) => { const x = a[sk.i], y = b[sk.i]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))) * sk.dir })
  const exportCsv = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv(cols, rows)], { type: 'text/csv' })); a.download = `${tab.toLowerCase().replace(/ /g, '-')}-${today}.csv`; a.click(); URL.revokeObjectURL(a.href) }
  return (<div className="space-y-4">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Analytics and reports</h1><button className="btn" onClick={exportCsv} disabled={!rows.length}><Download size={16}/>Export CSV</button></div>
    <div className="flex flex-wrap gap-2">{Object.keys(reports).map(t => <button key={t} className={tab === t ? 'btn' : 'btn-ghost'} onClick={() => { setTab(t); setQ(''); setSk({ i: -1, dir: 1 }) }}>{t}</button>)}</div>
    <div className="flex flex-wrap items-end gap-3"><input className="input max-w-sm" placeholder="Filter this report" value={q} onChange={e => setQ(e.target.value)}/>
      <label className="text-sm">From<input type="date" className="input mt-1" disabled={di < 0} value={from} onChange={e => setFrom(e.target.value)}/></label><label className="text-sm">To<input type="date" className="input mt-1" disabled={di < 0} value={to} onChange={e => setTo(e.target.value)}/></label>{di < 0 && <span className="text-xs text-muted pb-2">This report has no date column.</span>}{(from || to) && <button className="btn-ghost" onClick={() => { setFrom(''); setTo('') }}>Clear dates</button>}</div>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{cols.map((h, i) => <th key={h} className="p-3 font-medium" aria-sort={sk.i === i ? (sk.dir === 1 ? 'ascending' : 'descending') : 'none'}><button className="inline-flex items-center gap-1" onClick={() => setSk(p => ({ i, dir: p.i === i ? -p.dir : 1 }))}>{h}{sk.i === i && (sk.dir === 1 ? '▲' : '▼')}</button></th>)}</tr></thead>
      <tbody>{rows.length === 0 && <tr><td colSpan={cols.length} className="p-6 text-center text-muted">No data for this report and filter.</td></tr>}
        {rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="p-3">{typeof c === 'number' ? c.toLocaleString() : c ?? ''}</td>)}</tr>)}</tbody></table></div>
  </div>)
}
