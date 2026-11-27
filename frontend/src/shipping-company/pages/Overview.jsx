import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { alertsFor } from '../data/weather'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts'
const tone = { High: 'text-bad', Medium: 'text-warn' }
export default function Overview() {
  const [d, setD] = useState(null)
  useEffect(() => { Promise.all([api.getVessels(), api.getVoyages(), api.getRequests(), api.getCargo()]).then(([v, vy, rq, cg]) => setD({ v, vy, rq, cg })) }, [])
  if (!d) return <p className="text-muted">Loading fleet data…</p>
  const { v, vy, rq, cg } = d, today = new Date().toISOString().slice(0, 10)
  const live = vy.filter(x => !['Completed', 'Cancelled'].includes(x.status)), count = (s) => v.filter(x => x.status === s).length
  const active = cg.filter(c => c.cargoStatus !== 'Delivered')
  const stats = [['Registered vessels', v.length], ['Active voyages', live.length], ['In transit', count('In transit')], ['Docked at ports', count('Docked')], ['Available vessels', v.filter(x => x.active && !x.voyage && x.status === 'Available').length],
    ['Pending cargo requests', rq.filter(r => r.status === 'Pending').length], ['Active shipments', active.length], ['Delayed shipments', active.filter(c => c.date < today).length]]
  const util = v.map(x => ({ name: x.name.replace(/^M[VT] /, ''), pct: Math.round(cg.filter(c => c.vessel === x.name && c.cargoStatus !== 'Delivered').reduce((s, c) => s + c.qty, 0) / x.capacity * 100) }))
  const tally = (list, f) => Object.entries(list.reduce((a, x) => ({ ...a, [f(x)]: (a[f(x)] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }))
  const byStatus = tally(vy, x => x.status), byCargo = tally(cg, x => x.cargoStatus)
  const cols = ['#3d5f8f', '#b89f47', '#2e8562', '#8096b3', '#be3c32']
  const alerts = alertsFor(vy).sort((a, b) => (b.severity === 'High') - (a.severity === 'High')).slice(0, 3)
  const arrivals = [...live].sort((a, b) => a.eta.localeCompare(b.eta)).slice(0, 4)
  return (<div className="space-y-6">
    <h1 className="text-2xl font-semibold">Fleet overview</h1>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{stats.map(([l, n]) => <div key={l} className="card"><div className="text-sm text-muted">{l}</div><div className="text-2xl font-semibold">{n}</div></div>)}</div>
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="card h-72"><h2 className="font-medium mb-2">Fleet utilization (%)</h2><ResponsiveContainer><BarChart data={util}><XAxis dataKey="name" stroke="#8096b3"/><YAxis domain={[0, 100]} stroke="#8096b3"/><Tooltip/><Bar dataKey="pct" fill="#3d5f8f"/></BarChart></ResponsiveContainer></div>
      <div className="card h-72"><h2 className="font-medium mb-2">Voyage status</h2><ResponsiveContainer><PieChart><Pie data={byStatus} dataKey="value" nameKey="name" outerRadius={80} label>{byStatus.map((_, i) => <Cell key={i} fill={cols[i % 5]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div>
      <div className="card h-72"><h2 className="font-medium mb-2">Cargo by status</h2><ResponsiveContainer><PieChart><Pie data={byCargo} dataKey="value" nameKey="name" outerRadius={80} label>{byCargo.map((_, i) => <Cell key={i} fill={cols[i % 5]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div>
    </div>
    <div className="grid lg:grid-cols-3 gap-4 text-sm">
      <div className="card"><h2 className="font-medium mb-2">Recent voyage activity</h2>{vy.slice(0, 4).map(x => <div key={x.id} className="border-t border-line py-2">{x.id} · {x.vessel}<div className="text-muted">{x.status}: {x.from} to {x.to}</div></div>)}</div>
      <div className="card"><h2 className="font-medium mb-2">Upcoming arrivals</h2>{arrivals.length === 0 && <p className="text-muted">No vessels are due to arrive.</p>}{arrivals.map(x => <div key={x.id} className="border-t border-line py-2">{x.vessel} at {x.to}<div className="text-muted">ETA {x.eta}</div></div>)}</div>
      <div className="card"><h2 className="font-medium mb-2">Active risk alerts</h2>{alerts.length === 0 && <p className="text-muted">No weather risks on active routes.</p>}{alerts.map(a => <div key={a.id} className="border-t border-line py-2"><span className={`font-semibold ${tone[a.severity]}`}>{a.severity}</span> · {a.warning}<div className="text-muted">{a.vessel} near {a.location}</div></div>)}<Link to="risk" className="text-brand text-sm">View all alerts</Link></div>
    </div>
  </div>)
}
