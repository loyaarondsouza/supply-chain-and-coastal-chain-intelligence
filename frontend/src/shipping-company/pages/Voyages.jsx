import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../services/api'
import useSort from '../hooks/useSort'
import { ports } from '../data/vessels'
import Modal from '../components/Modal'
import VoyageDetail from '../components/VoyageDetail'
export const statuses = ['Planned', 'Awaiting berth', 'Docked', 'Loading', 'Ready for departure', 'In transit', 'Arrived', 'Unloading', 'Completed', 'Delayed', 'Cancelled']
const blank = { from: ports[0], to: ports[1], vessel: '', departure: '', eta: '', berths: true }
export default function Voyages() {
  const [vy, setVy] = useState(null), [vs, setVs] = useState([]), [form, setForm] = useState(null), [errs, setErrs] = useState({}), [flt, setFlt] = useState('All'), [cg, setCg] = useState([]), [sel, setSel] = useState(null), [view, setView] = useState('Active')
  const load = () => { api.getVoyages().then(setVy); api.getVessels().then(setVs); api.getCargo().then(setCg) }
  useEffect(load, [])
  const { sorted, th } = useSort(vy || [], 'id')
  if (!vy) return <p className="text-muted">Loading voyages…</p>
  const free = vs.filter(v => v.active && !v.voyage && v.status === 'Available')
  const submit = async (e) => { e.preventDefault(); const er = {}
    if (form.from === form.to) er.to = 'Destination must differ from the source port'
    if (!form.vessel) er.vessel = free.length ? 'Select an available vessel' : 'No vessels are available right now'
    if (!form.departure) er.departure = 'Enter a departure time'
    if (!form.eta || form.eta <= form.departure) er.eta = 'Arrival must be after departure'
    setErrs(er); if (Object.keys(er).length) return
    const { berths, ...v } = form
    await api.createVoyage({ ...v, eta: v.eta.slice(0, 10) })
    if (berths) { await api.requestBerth({ port: v.from, vessel: v.vessel, purpose: 'Loading', eta: v.departure }); await api.requestBerth({ port: v.to, vessel: v.vessel, purpose: 'Arrival and docking', eta: v.eta }) } setForm(null); load() }
  const shown = sorted.filter(v => (view === 'History') === ['Completed', 'Cancelled'].includes(v.status) && (flt === 'All' || v.status === flt))
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const err = (k) => errs[k] && <span className="text-bad text-xs">{errs[k]}</span>
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-semibold">Voyages</h1><button className="btn" onClick={() => { setErrs({}); setForm(blank) }}><Plus size={16}/>Create voyage</button></div>
    <div className="flex gap-2">{['Active', 'History'].map(x => <button key={x} className={view === x ? 'btn' : 'btn-ghost'} onClick={() => { setView(x); setFlt('All') }}>{x}</button>)}</div>
    <select className="input max-w-xs" value={flt} onChange={e => setFlt(e.target.value)} aria-label="Filter by status"><option>All</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('id', 'Voyage')}{th('vessel', 'Vessel')}{th('from', 'Route')}{th('eta', 'ETA')}{th('status', 'Status')}<th/></tr></thead>
      <tbody>{shown.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">No voyages with this status.</td></tr>}
        {shown.map(v => { const closed = ['Completed', 'Cancelled'].includes(v.status); return <tr key={v.id} className="border-t border-line"><td className="p-3 font-medium">{v.id}</td><td className="p-3">{v.vessel}</td><td className="p-3">{v.from} to {v.to}</td><td className="p-3">{v.eta}</td>
          <td className="p-3"><select className="input" disabled={closed} value={v.status} aria-label="Update status" onChange={e => api.setVoyageStatus(v.id, e.target.value).then(load)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></td>
          <td className="p-3 flex gap-1"><button className="btn-ghost" onClick={() => setSel(v.id)}>Details</button>{!closed && <button className="btn-ghost" onClick={() => window.confirm(`Cancel ${v.id}?`) && api.setVoyageStatus(v.id, 'Cancelled').then(load)}>Cancel</button>}</td></tr> })}</tbody></table></div>
    {sel && vy.find(x => x.id === sel) && <VoyageDetail voyage={vy.find(x => x.id === sel)} vessel={vs.find(x => x.name === vy.find(x => x.id === sel).vessel)} cargo={cg} onClose={() => setSel(null)} onChange={load}/>}
    {form && <Modal title="Create voyage" onClose={() => setForm(null)}><form onSubmit={submit} className="grid grid-cols-2 gap-3">
      <label className="text-sm">Source port<select className="input mt-1" value={form.from} onChange={set('from')}>{ports.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="text-sm">Destination port<select className="input mt-1" value={form.to} onChange={set('to')}>{ports.map(p => <option key={p}>{p}</option>)}</select>{err('to')}</label>
      <label className="text-sm col-span-2">Vessel (available only)<select className="input mt-1" value={form.vessel} onChange={set('vessel')}><option value="">Select vessel</option>{free.map(v => <option key={v.id}>{v.name}</option>)}</select>{err('vessel')}</label>
      <label className="text-sm">Planned departure<input type="datetime-local" className="input mt-1" value={form.departure} onChange={set('departure')}/>{err('departure')}</label>
      <label className="text-sm">Expected arrival<input type="datetime-local" className="input mt-1" value={form.eta} onChange={set('eta')}/>{err('eta')}</label>
      <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.berths} onChange={e => setForm({ ...form, berths: e.target.checked })}/>Request berths at both ports now. The port authorities will confirm them.</label>
      <div className="col-span-2 flex justify-end"><button className="btn">Create voyage</button></div></form></Modal>}
  </div>)
}
