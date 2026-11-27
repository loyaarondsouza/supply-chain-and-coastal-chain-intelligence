import { useEffect, useState } from 'react'
import { api } from '../services/api'
import useSort from '../hooks/useSort'
import Modal from '../components/Modal'
export default function CargoRequests() {
  const [rq, setRq] = useState(null), [vs, setVs] = useState([]), [tab, setTab] = useState('Pending'), [sel, setSel] = useState(null), [pick, setPick] = useState(''), [err, setErr] = useState('')
  const load = () => { api.getRequests().then(setRq); api.getVessels().then(setVs) }
  useEffect(load, [])
  const { sorted, th } = useSort(rq || [], 'id')
  if (!rq) return <p className="text-muted">Loading requests…</p>
  const shown = sorted.filter(r => (tab === 'Pending') === (r.status === 'Pending'))
  const fits = sel ? vs.filter(v => v.active && v.status === 'Available' && !v.voyage && v.capacity >= sel.qty) : []
  const accept = async () => { if (!pick) return setErr(fits.length ? 'Select a vessel to assign' : 'No available vessel can carry this quantity'); await api.decideRequest(sel.id, 'Accepted', pick); setSel(null); setPick(''); setErr(''); load() }
  return (<div className="space-y-4">
    <h1 className="text-2xl font-semibold">Cargo requests</h1>
    <div className="flex gap-2">{['Pending', 'History'].map(t => <button key={t} className={tab === t ? 'btn' : 'btn-ghost'} onClick={() => setTab(t)}>{t}</button>)}</div>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('id', 'Request')}{th('owner', 'Cargo owner')}{th('category', 'Category')}{th('qty', 'Quantity (t)')}{th('from', 'Route')}{th('date', 'Date')}{th('status', 'Status')}<th/></tr></thead>
      <tbody>{shown.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted">{tab === 'Pending' ? 'No pending requests.' : 'No past requests yet.'}</td></tr>}
        {shown.map(r => <tr key={r.id} className="border-t border-line"><td className="p-3 font-medium">{r.id}</td><td className="p-3">{r.owner}</td><td className="p-3">{r.category}</td><td className="p-3">{r.qty.toLocaleString()}</td><td className="p-3">{r.from} to {r.to}</td><td className="p-3">{r.date}</td><td className="p-3">{r.status}{r.vessel && ` (${r.vessel})`}</td>
          <td className="p-3 flex gap-1">{r.status === 'Pending' && <><button className="btn" onClick={() => { setSel(r); setPick(''); setErr('') }}>Review</button><button className="btn-ghost" onClick={() => api.decideRequest(r.id, 'Rejected').then(load)}>Reject</button></>}</td></tr>)}</tbody></table></div>
    {sel && <Modal title={`Accept ${sel.id}`} onClose={() => setSel(null)}>
      <p className="text-sm text-muted">{sel.qty.toLocaleString()} t of {sel.category} for {sel.owner}, {sel.from} to {sel.to}.</p>
      <label className="text-sm block">Assign vessel (capacity ≥ quantity)<select className="input mt-1" value={pick} onChange={e => setPick(e.target.value)}><option value="">Select vessel</option>{fits.map(v => <option key={v.id} value={v.name}>{v.name}: {v.capacity.toLocaleString()} t</option>)}</select></label>
      {err && <span className="text-bad text-xs">{err}</span>}
      <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => api.decideRequest(sel.id, 'Rejected').then(() => { setSel(null); load() })}>Reject</button><button className="btn" onClick={accept}>Accept and assign</button></div></Modal>}
  </div>)
}
