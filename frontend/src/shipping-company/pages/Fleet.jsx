import { useEffect, useState } from 'react'
import { api } from '../services/api'
import useSort from '../hooks/useSort'
import { Plus, Pencil, Power } from 'lucide-react'
const types = ['General Cargo', 'Bulk Carrier', 'Container', 'Tanker']
const empty = { name: '', imo: '', type: types[0], capacity: '', length: '', width: '', draft: '', status: 'Available', active: true }
export default function Fleet() {
  const [rows, setRows] = useState(null), [form, setForm] = useState(null), [errs, setErrs] = useState({}), [q, setQ] = useState('')
  const refresh = () => api.getVessels().then(setRows)
  useEffect(() => { refresh() }, [])
  const { sorted, th } = useSort(rows || [], 'name')
  const validate = (f) => { const e = {}
    if (!f.name.trim()) e.name = 'Enter the vessel name'
    if (!/^\d{7}$/.test(f.imo)) e.imo = 'IMO number must be 7 digits'
    else if (rows.some(r => r.imo === f.imo && r.id !== f.id)) e.imo = 'This IMO number is already registered'
    ;['capacity', 'length', 'width', 'draft'].forEach(k => { if (!(+f[k] > 0)) e[k] = 'Enter a number greater than 0' })
    return e }
  const submit = async (ev) => { ev.preventDefault(); const e = validate(form); setErrs(e)
    if (Object.keys(e).length) return
    await api.saveVessel({ ...form, capacity: +form.capacity, length: +form.length, width: +form.width, draft: +form.draft }); setForm(null); refresh() }
  if (!rows) return <p className="text-muted">Loading vessels…</p>
  const shown = sorted.filter(r => (r.name + r.imo).toLowerCase().includes(q.toLowerCase()))
  const field = (k, label, type = 'text') => <label className="block text-sm">{label}<input className="input mt-1" type={type} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}/>{errs[k] && <span className="text-bad text-xs">{errs[k]}</span>}</label>
  return (<div className="space-y-4">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Fleet management</h1><button className="btn" onClick={() => { setErrs({}); setForm(empty) }}><Plus size={16}/>Register vessel</button></div>
    <input className="input max-w-sm" placeholder="Search by name or IMO" value={q} onChange={e => setQ(e.target.value)}/>
    <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('name', 'Vessel')}{th('imo', 'IMO')}{th('type', 'Type')}{th('capacity', 'Capacity (t)')}{th('status', 'Status')}{th('location', 'Location')}{th('voyage', 'Voyage')}<th/></tr></thead>
      <tbody>{shown.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted">No vessels match. Register a vessel to get started.</td></tr>}
        {shown.map(r => <tr key={r.id} className={`border-t border-line ${r.active ? '' : 'opacity-50'}`}><td className="p-3 font-medium">{r.name}</td><td className="p-3">{r.imo}</td><td className="p-3">{r.type}</td><td className="p-3">{r.capacity.toLocaleString()}</td><td className="p-3">{r.active ? r.status : 'Deactivated'}</td><td className="p-3">{r.location}</td><td className="p-3">{r.voyage || 'None'}</td>
          <td className="p-3 flex gap-1"><button className="btn-ghost" aria-label="Edit" onClick={() => { setErrs({}); setForm(r) }}><Pencil size={14}/></button><button className="btn-ghost" aria-label="Toggle active" onClick={() => api.setVesselActive(r.id, !r.active).then(refresh)}><Power size={14}/></button></td></tr>)}</tbody></table></div>
    {form && <div className="fixed inset-0 bg-black/50 grid place-items-center p-4 z-[1000]"><form onSubmit={submit} className="card w-full max-w-lg space-y-3">
      <h2 className="font-semibold">{form.id ? 'Edit vessel' : 'Register vessel'}</h2>
      <div className="grid grid-cols-2 gap-3">{field('name', 'Vessel name')}{field('imo', 'IMO number')}
        <label className="block text-sm">Vessel type<select className="input mt-1" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{types.map(t => <option key={t}>{t}</option>)}</select></label>
        {field('capacity', 'Cargo capacity (t)', 'number')}{field('length', 'Length (m)', 'number')}{field('width', 'Width (m)', 'number')}{field('draft', 'Draft (m)', 'number')}</div>
      <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn">Save vessel</button></div></form></div>}
  </div>)
}
