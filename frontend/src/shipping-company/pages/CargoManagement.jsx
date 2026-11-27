import { useEffect, useState } from 'react'
import { api } from '../services/api'
import useSort from '../hooks/useSort'
export const cargoStates = ['Awaiting loading', 'Loading', 'Loaded', 'In transit', 'Unloading', 'Delivered']
export default function CargoManagement() {
  const [cg, setCg] = useState(null), [vs, setVs] = useState([]), [msg, setMsg] = useState('')
  const load = () => { api.getCargo().then(setCg); api.getVessels().then(setVs) }
  useEffect(load, [])
  const { sorted, th } = useSort(cg || [], 'id')
  if (!cg) return <p className="text-muted">Loading cargo…</p>
  const used = (name, skip) => cg.filter(c => c.vessel === name && c.id !== skip && c.cargoStatus !== 'Delivered').reduce((s, c) => s + c.qty, 0)
  const room = (v, skip) => v.capacity - used(v.name, skip)
  const reassign = async (c, name) => { const v = vs.find(x => x.name === name)
    if (room(v, c.id) < c.qty) return setMsg(`${name} has only ${room(v, c.id).toLocaleString()} t free; ${c.id} needs ${c.qty.toLocaleString()} t.`)
    setMsg(''); await api.decideRequest(c.id, 'Accepted', name); await api.updateCargo(c.id, {}, `Reassigned to ${name}`); load() }
  const setStatus = async (c, s) => { await api.updateCargo(c.id, { cargoStatus: s, ...(s === 'Loaded' || s === 'In transit' || s === 'Delivered' ? { progress: 100 } : {}) }, `Cargo status: ${s}`); load() }
  return (<div className="space-y-4">
    <h1 className="text-2xl font-semibold">Cargo management</h1>
    {msg && <div role="alert" className="card border-bad text-bad text-sm">{msg}</div>}
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{vs.filter(v => v.active).map(v => <div key={v.id} className="card"><div className="text-sm font-medium">{v.name}</div><div className="text-xs text-muted">{room(v).toLocaleString()} of {v.capacity.toLocaleString()} t free</div>
      <div className="mt-2 h-2 rounded bg-bg"><div className="h-2 rounded bg-brand" style={{ width: `${Math.min(100, used(v.name) / v.capacity * 100)}%` }}/></div></div>)}</div>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('id', 'Cargo')}{th('owner', 'Owner')}{th('qty', 'Quantity (t)')}{th('vessel', 'Vessel')}{th('cargoStatus', 'Status')}{th('progress', 'Progress (%)')}</tr></thead>
      <tbody>{cg.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">No cargo assigned yet. Accept a request to see it here.</td></tr>}
        {sorted.map(c => <tr key={c.id} className="border-t border-line"><td className="p-3"><div className="font-medium">{c.id}</div><div className="text-xs text-muted">{c.category}</div></td><td className="p-3">{c.owner}</td><td className="p-3">{c.qty.toLocaleString()}</td>
          <td className="p-3"><select className="input" value={c.vessel} onChange={e => reassign(c, e.target.value)}>{vs.filter(v => v.active).map(v => <option key={v.id}>{v.name}</option>)}</select></td>
          <td className="p-3"><select className="input" value={c.cargoStatus} onChange={e => setStatus(c, e.target.value)}>{cargoStates.map(s => <option key={s}>{s}</option>)}</select></td>
          <td className="p-3"><input type="number" min="0" max="100" className="input w-20" value={c.progress} onChange={e => api.updateCargo(c.id, { progress: Math.max(0, Math.min(100, +e.target.value || 0)) }).then(load)}/></td></tr>)}</tbody></table></div>
  </div>)
}
