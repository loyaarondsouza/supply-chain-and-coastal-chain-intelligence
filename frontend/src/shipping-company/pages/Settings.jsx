import { useEffect, useState } from 'react'
import { api } from '../services/api'
import useSort from '../hooks/useSort'
import { roles } from '../data/company'
import { nav } from '../components/layout/Layout'
import Modal from '../components/Modal'
const mails = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export default function Settings() {
  const [tab, setTab] = useState('Company profile'), [co, setCo] = useState(null), [emps, setEmps] = useState(null), [pm, setPm] = useState(null)
  const [errs, setErrs] = useState({}), [ok, setOk] = useState(''), [form, setForm] = useState(null)
  const load = () => { api.getCompany().then(setCo); api.getEmployees().then(setEmps); api.getPerms().then(setPm) }
  useEffect(load, [])
  const { sorted, th } = useSort(emps || [], 'name')
  if (!co || !emps || !pm) return <p className="text-muted">Loading settings…</p>
  const err = (k) => errs[k] && <span className="text-bad text-xs">{errs[k]}</span>
  const saveCo = async (e) => { e.preventDefault(); const er = {}
    if (!co.name.trim()) er.name = 'Enter the company name'
    if (!mails.test(co.email)) er.email = 'Enter a valid email address'
    if (!/^\+?[0-9 ]{8,15}$/.test(co.phone)) er.phone = 'Enter a phone number with 8 to 15 digits'
    if (!co.address.trim()) er.address = 'Enter the registered address'
    setErrs(er); if (Object.keys(er).length) return; await api.saveCompany(co); setOk('Company details saved.') }
  const saveEmp = async (e) => { e.preventDefault(); const er = {}
    if (!form.name.trim()) er.name = 'Enter the employee name'
    if (!mails.test(form.email)) er.email = 'Enter a valid email address'
    else if (emps.some(x => x.email === form.email && x.id !== form.id)) er.email = 'This email already has access'
    setErrs(er); if (Object.keys(er).length) return; await api.saveEmployee(form); setForm(null); load() }
  const toggle = async (role, mod) => { const cur = pm[role] || [], n = { ...pm, [role]: cur.includes(mod) ? cur.filter(m => m !== mod) : [...cur, mod] }; setPm(n); api.savePerms(n) }
  const field = (o, set, k, label, ro) => <label className="block text-sm">{label}<input className="input mt-1" readOnly={ro} value={o[k]} onChange={e => { set({ ...o, [k]: e.target.value }); setOk('') }}/>{err(k)}</label>
  return (<div className="space-y-4">
    <h1 className="text-2xl font-semibold">Settings</h1>
    <div className="flex flex-wrap gap-2">{['Company profile', 'Employees', 'Roles and permissions'].map(t => <button key={t} className={tab === t ? 'btn' : 'btn-ghost'} onClick={() => { setTab(t); setErrs({}) }}>{t}</button>)}</div>
    {tab === 'Company profile' && <form onSubmit={saveCo} className="card grid sm:grid-cols-2 gap-3 max-w-3xl">
      {field(co, setCo, 'name', 'Company name')}{field(co, setCo, 'regNo', 'Registration number', true)}{field(co, setCo, 'registeredOn', 'Registered on', true)}{field(co, setCo, 'email', 'Contact email')}{field(co, setCo, 'phone', 'Contact phone')}
      <div className="sm:col-span-2">{field(co, setCo, 'address', 'Registered address')}</div>
      <div className="sm:col-span-2 flex items-center gap-3"><button className="btn">Save changes</button>{ok && <span role="status" className="text-sm text-ok">{ok}</span>}</div></form>}
    {tab === 'Employees' && <><div className="flex justify-end"><button className="btn" onClick={() => { setErrs({}); setForm({ name: '', email: '', role: 'Viewer' }) }}>Add employee</button></div>
      <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{th('name', 'Name')}{th('email', 'Email')}{th('role', 'Role')}<th/></tr></thead>
        <tbody>{emps.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted">No authorized employees. Add one to grant access.</td></tr>}
          {sorted.map(x => <tr key={x.id} className="border-t border-line"><td className="p-3 font-medium">{x.name}</td><td className="p-3">{x.email}</td><td className="p-3">{x.role}</td>
            <td className="p-3 flex gap-1"><button className="btn-ghost" onClick={() => { setErrs({}); setForm(x) }}>Edit</button><button className="btn-ghost" onClick={() => window.confirm(`Remove ${x.name}?`) && api.removeEmployee(x.id).then(load)}>Remove</button></td></tr>)}</tbody></table></div></>}
    {tab === 'Roles and permissions' && <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr><th className="p-3 font-medium">Module</th>{roles.map(r => <th key={r} className="p-3 font-medium">{r}</th>)}</tr></thead>
      <tbody>{nav.slice(1, -1).map(([m]) => <tr key={m} className="border-t border-line"><td className="p-3">{m}</td>{roles.map(r => <td key={r} className="p-3"><input type="checkbox" aria-label={`${r} access to ${m}`} disabled={r === 'Admin'} checked={r === 'Admin' || (pm[r] || []).includes(m)} onChange={() => toggle(r, m)}/></td>)}</tr>)}</tbody></table></div>}
    {form && <Modal title={form.id ? 'Edit employee' : 'Add employee'} onClose={() => setForm(null)}><form onSubmit={saveEmp} className="space-y-3">
      {field(form, setForm, 'name', 'Full name')}{field(form, setForm, 'email', 'Work email')}
      <label className="block text-sm">Role<select className="input mt-1" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>{roles.map(r => <option key={r}>{r}</option>)}</select></label>
      <div className="flex justify-end"><button className="btn">Save employee</button></div></form></Modal>}
  </div>)
}
