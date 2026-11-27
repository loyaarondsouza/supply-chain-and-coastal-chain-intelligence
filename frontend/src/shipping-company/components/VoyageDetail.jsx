import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { buildRoutes } from '../data/geo'
import Modal from './Modal'
export default function VoyageDetail({ voyage: v, vessel, cargo, onClose, onChange }) {
  const [pick, setPick] = useState(''), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [prog, setProg] = useState({})
  useEffect(() => { api.getProgress().then(setProg) }, [v.id])
  const route = buildRoutes(v.from, v.to)[0], closed = ['Completed', 'Cancelled'].includes(v.status)
  const mine = cargo.filter(c => c.voyageId === v.id), free = cargo.filter(c => c.vessel === v.vessel && !c.voyageId)
  const loaded = mine.reduce((s, c) => s + c.qty, 0)
  const f = prog[v.id] ?? 0
  const hours = v.status === 'In transit' && route ? Math.round(route.dist * (1 - f) / 10) : null
  const predicted = hours == null ? null : new Date(Date.now() + hours * 36e5)
  const lateH = predicted ? Math.round((predicted - new Date(v.eta + 'T23:59')) / 36e5) : 0
  const assign = async () => { const c = free.find(x => x.id === pick)
    if (!c) return setErr('Select cargo to assign')
    if (vessel && loaded + c.qty > vessel.capacity) return setErr(`This would load ${(loaded + c.qty).toLocaleString()} t on a ${vessel.capacity.toLocaleString()} t vessel`)
    setErr(''); setPick(''); await api.updateCargo(c.id, { voyageId: v.id }, `Assigned to voyage ${v.id}`); onChange() }
  const notify = async () => { const n = await api.notifyOwners(v.id, lateH > 0 ? `Expected ${lateH} h late.` : 'Voyage delayed.'); setMsg(n ? `${n} cargo owner(s) notified.` : 'No cargo is assigned to this voyage yet.'); onChange() }
  return (<Modal title={`Voyage ${v.id}`} onClose={onClose}>
    <div className="text-sm space-y-1"><div>{v.vessel}: {v.from} to {v.to}</div><div>Status: {v.status}</div>
      <div>Planned ETA {v.eta}{predicted && ` · predicted ${predicted.toISOString().slice(0, 16).replace('T', ' ')} (${lateH > 0 ? `${lateH} h late` : 'on time'})`}</div>
      {route && <div className="text-muted">{route.dist} nm, about {route.hours} h by the inshore route</div>}</div>
    <div><h3 className="text-sm font-medium">Cargo on this voyage ({loaded.toLocaleString()} t{vessel && ` of ${vessel.capacity.toLocaleString()} t`})</h3>
      {mine.length === 0 && <p className="text-sm text-muted">No cargo assigned yet.</p>}
      {mine.map(c => <div key={c.id} className="flex justify-between text-sm border-t border-line py-1"><span>{c.id} · {c.owner} · {c.qty.toLocaleString()} t</span>{!closed && <button className="text-brand" onClick={() => api.updateCargo(c.id, { voyageId: null }, `Removed from voyage ${v.id}`).then(onChange)}>Remove</button>}</div>)}</div>
    {!closed && <div className="flex gap-2"><select className="input" value={pick} onChange={e => setPick(e.target.value)} aria-label="Cargo to assign"><option value="">{free.length ? 'Select cargo' : 'No unassigned cargo on this vessel'}</option>{free.map(c => <option key={c.id} value={c.id}>{c.id} · {c.owner} · {c.qty.toLocaleString()} t</option>)}</select><button className="btn" onClick={assign}>Assign cargo</button></div>}
    {err && <span className="text-bad text-xs">{err}</span>}
    {!closed && (v.status === 'Delayed' || lateH > 0) && <div className="flex items-center gap-3"><button className="btn-ghost" onClick={notify}>Notify cargo owners of delay</button>{msg && <span role="status" className="text-sm text-ok">{msg}</span>}</div>}
  </Modal>)
}
