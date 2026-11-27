import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { buildRoutes } from '../data/geo'
import { alertsFor, wx, severity } from '../data/weather'
import Modal from '../components/Modal'
const tone = { High: 'text-bad', Medium: 'text-warn', Low: 'text-ok' }
export default function RiskWeather() {
  const [vy, setVy] = useState(null), [ack, setAck] = useState([]), [sel, setSel] = useState(null), [vid, setVid] = useState(''), [sv, setSv] = useState('All')
  useEffect(() => {
    api.getVoyages().then(v => { setVy(v); setVid(v.find(x => !['Completed', 'Cancelled'].includes(x.status))?.id || '') })
    api.getAcknowledgedRisks().then(setAck)
  }, [])
  if (!vy) return <p className="text-muted">Loading weather data…</p>
  const acknowledge = async (id) => { const n = await api.acknowledgeRisk(id); setAck(n); setSel(null) }
  const alerts = alertsFor(vy).sort((a, b) => (b.severity === 'High') - (a.severity === 'High')).filter(a => sv === 'All' || a.severity === sv)
  const v = vy.find(x => x.id === vid), pts = v ? buildRoutes(v.from, v.to)[0]?.pts || [] : []
  return (<div className="space-y-6">
    <h1 className="text-2xl font-semibold">Risk and weather</h1>
    <section className="space-y-2"><div className="flex items-center justify-between"><h2 className="font-medium">Risk alerts</h2>
      <select className="input w-40" value={sv} onChange={e => setSv(e.target.value)} aria-label="Filter by severity">{['All', 'High', 'Medium'].map(s => <option key={s}>{s}</option>)}</select></div>
      {alerts.length === 0 && <div className="card text-sm text-muted">No weather risks on active routes.</div>}
      {alerts.map(a => <button key={a.id} onClick={() => setSel(a)} className={`card w-full text-left text-sm ${ack.includes(a.id) ? 'opacity-60' : ''}`}>
        <span className={`font-semibold ${tone[a.severity]}`}>{a.severity}</span> · {a.warning} near {a.location}<div className="text-muted">{a.vessel} ({a.voyage}) · possible delay {a.delayH} h{ack.includes(a.id) && ' · Acknowledged'}</div></button>)}</section>
    <section className="space-y-2"><div className="flex items-center justify-between"><h2 className="font-medium">Weather along route</h2>
      <select className="input w-56" value={vid} onChange={e => setVid(e.target.value)} aria-label="Voyage">{vy.filter(x => !['Completed', 'Cancelled'].includes(x.status)).map(x => <option key={x.id} value={x.id}>{x.id} · {x.from} to {x.to}</option>)}</select></div>
      <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{['Waypoint', 'Wind (kn)', 'Waves (m)', 'Risk'].map(h => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{pts.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted">Select an active voyage to see its route weather.</td></tr>}
          {pts.map(p => { const w = wx(p.name), s = severity(w); return <tr key={p.name} className="border-t border-line"><td className="p-3">{p.name}</td><td className="p-3">{w.wind}</td><td className="p-3">{w.wave}</td><td className={`p-3 ${tone[s]}`}>{s}</td></tr> })}</tbody></table></div></section>
    {sel && <Modal title={sel.warning} onClose={() => setSel(null)}>
      <p className="text-sm">{sel.vessel} ({sel.voyage}) near {sel.location}: wind {sel.wind} kn, waves {sel.wave} m. Severity: <b className={tone[sel.severity]}>{sel.severity}</b>. Expect a delay of about {sel.delayH} hours.</p>
      <p className="text-sm"><b>Recommended action:</b> {sel.action}</p>
      <div className="flex justify-end"><button className="btn" disabled={ack.includes(sel.id)} onClick={() => acknowledge(sel.id)}>{ack.includes(sel.id) ? 'Acknowledged' : 'Acknowledge alert'}</button></div></Modal>}
  </div>)
}
