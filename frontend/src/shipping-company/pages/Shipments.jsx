import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { predictEta } from '../utils/eta'
import useSort from '../hooks/useSort'
import { cargoStates } from './CargoManagement'
import Modal from '../components/Modal'
export default function Shipments() {
  const [rows, setRows] = useState(null), [vy, setVy] = useState([]), [prog, setProg] = useState({}), [q, setQ] = useState(''), [st, setSt] = useState('All'), [sel, setSel] = useState(null), [note, setNote] = useState(''), [err, setErr] = useState('')
  const load = () => { api.getVoyages().then(setVy); api.getProgress().then(setProg); return api.getCargo().then(r => { setRows(r); setSel(s => s && r.find(x => x.id === s.id)) }) }
  useEffect(() => { load() }, [])
  const { sorted, th } = useSort(rows || [], 'id')
  if (!rows) return <p className="text-muted">Loading shipments…</p>
  const shown = sorted.filter(r => (st === 'All' || r.cargoStatus === st) && (r.id + r.owner + r.vessel).toLowerCase().includes(q.toLowerCase()))
  const eta = (r) => predictEta(vy.find(x => x.id === r.voyageId) || {}, prog)?.date || r.date
  const late = (r) => r.cargoStatus !== 'Delivered' && (r.date < new Date().toISOString().slice(0, 10) || eta(r) > r.date)
  const add = async (e) => { e.preventDefault(); if (!note.trim()) return setErr('Enter the event details'); await api.updateCargo(sel.id, {}, note.trim()); setNote(''); setErr(''); load() }
  return (<div className="space-y-4">
    <h1 className="text-2xl font-semibold">Shipments</h1>
    <div className="flex flex-wrap gap-2"><input className="input max-w-xs" placeholder="Search ID, owner or vessel" value={q} onChange={e => setQ(e.target.value)}/><select className="input max-w-xs" value={st} onChange={e => setSt(e.target.value)}><option>All</option>{cargoStates.map(s => <option key={s}>{s}</option>)}</select></div>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('id', 'Shipment')}{th('owner', 'Cargo owner')}{th('vessel', 'Vessel')}{th('from', 'Route')}{th('qty', 'Quantity (t)')}{th('cargoStatus', 'Status')}{th('date', 'ETA')}<th/></tr></thead>
      <tbody>{shown.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted">No shipments match your filters.</td></tr>}
        {shown.map(r => <tr key={r.id} className="border-t border-line"><td className="p-3 font-medium">SH-{r.id.slice(3)}</td><td className="p-3">{r.owner}</td><td className="p-3">{r.vessel}</td><td className="p-3">{r.from} to {r.to}</td><td className="p-3">{r.qty.toLocaleString()}</td><td className="p-3">{r.cargoStatus}</td>
          <td className={`p-3 ${late(r) ? 'text-bad' : ''}`}>{eta(r)}{late(r) && ' (delayed)'}</td><td className="p-3"><button className="btn-ghost" onClick={() => { setSel(r); setErr('') }}>Details</button></td></tr>)}</tbody></table></div>
    {sel && <Modal title={`Shipment SH-${sel.id.slice(3)}`} onClose={() => setSel(null)}>
      <p className="text-sm text-muted">{sel.qty.toLocaleString()} t of {sel.category} on {sel.vessel}. Status: {sel.cargoStatus}, {sel.progress}% complete.</p>
      <form onSubmit={add} className="flex gap-2"><input className="input" placeholder="Add event, e.g. Customs cleared" value={note} onChange={e => setNote(e.target.value)}/><button className="btn">Add event</button></form>
      {err && <span className="text-bad text-xs">{err}</span>}
      <ul className="max-h-60 overflow-y-auto text-sm">{sel.events.length === 0 && <li className="text-muted">No events recorded yet.</li>}{sel.events.map((e, i) => <li key={i} className="border-t border-line py-2"><span className="text-muted">{e.at}</span> {e.text}</li>)}</ul></Modal>}
  </div>)
}
