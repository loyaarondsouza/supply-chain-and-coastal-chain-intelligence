import { useEffect, useState } from 'react'
import { api } from '../services/api'
import useSort from '../hooks/useSort'
import { portInfo } from '../data/ports'
import Modal from '../components/Modal'
const purposes = ['Arrival and docking', 'Loading', 'Unloading', 'Departure']
export default function PortCoordination() {
  const [bs, setBs] = useState(null), [vs, setVs] = useState([]), [form, setForm] = useState(null), [errs, setErrs] = useState({})
  const load = () => { api.getBerths().then(setBs); api.getVessels().then(setVs) }
  useEffect(() => { load(); const t = setInterval(load, 2000); return () => clearInterval(t) }, [])
  const { sorted, th } = useSort(bs || [], 'created', -1)
  if (!bs) return <p className="text-muted">Loading port data…</p>
  const submit = async (e) => { e.preventDefault(); const er = {}
    if (!form.vessel) er.vessel = 'Select a vessel'
    if (!form.eta) er.eta = 'Enter the expected arrival time'
    setErrs(er); if (Object.keys(er).length) return
    await api.requestBerth(form); setForm(null); load() }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (<div className="space-y-6">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Port coordination</h1><button className="btn" onClick={() => { setErrs({}); setForm({ port: portInfo[0].name, vessel: '', purpose: purposes[0], eta: '' }) }}>Request berth</button></div>
    <p className="text-sm text-muted">Berths are assigned by each Port Authority. Your request stays pending until the port responds.</p>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{portInfo.map(p => <div key={p.name} className="card"><div className="font-medium">{p.name}</div><div className="text-xs text-muted">{p.authority}</div><div className="mt-2 text-sm">{p.free} of {p.berths} berths free · {p.depth} m depth</div></div>)}</div>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('id', 'Request')}{th('port', 'Port')}{th('vessel', 'Vessel')}{th('purpose', 'Purpose')}{th('eta', 'Expected')}{th('status', 'Status')}{th('berth', 'Berth')}<th/></tr></thead>
      <tbody>{bs.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted">No berth requests yet. Request a berth at the source and destination ports of each voyage.</td></tr>}
        {sorted.map(b => <tr key={b.id} className="border-t border-line"><td className="p-3 font-medium">{b.id}</td><td className="p-3">{b.port}</td><td className="p-3">{b.vessel}</td><td className="p-3">{b.purpose}</td><td className="p-3">{b.eta.replace('T', ' ')}</td><td className="p-3">{b.status}{b.note && `: ${b.note}`}</td><td className="p-3">{b.berth || 'Not assigned'}</td>
          <td className="p-3">{b.status === 'Approved' && <button className="btn-ghost" onClick={() => api.updateBerth(b.id, { status: 'Departed' }).then(load)}>Submit departure</button>}</td></tr>)}</tbody></table></div>
    {form && <Modal title="Request berth" onClose={() => setForm(null)}><form onSubmit={submit} className="grid grid-cols-2 gap-3">
      <label className="text-sm">Port<select className="input mt-1" value={form.port} onChange={set('port')}>{portInfo.map(p => <option key={p.name}>{p.name}</option>)}</select></label>
      <label className="text-sm">Purpose<select className="input mt-1" value={form.purpose} onChange={set('purpose')}>{purposes.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="text-sm">Vessel<select className="input mt-1" value={form.vessel} onChange={set('vessel')}><option value="">Select vessel</option>{vs.filter(v => v.active).map(v => <option key={v.id}>{v.name}</option>)}</select>{errs.vessel && <span className="text-bad text-xs">{errs.vessel}</span>}</label>
      <label className="text-sm">Expected arrival<input type="datetime-local" className="input mt-1" value={form.eta} onChange={set('eta')}/>{errs.eta && <span className="text-bad text-xs">{errs.eta}</span>}</label>
      <div className="col-span-2 flex justify-end"><button className="btn">Send request</button></div></form></Modal>}
  </div>)
}
