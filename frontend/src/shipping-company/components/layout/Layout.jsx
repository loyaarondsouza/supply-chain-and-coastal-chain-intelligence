import { useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom'
import { Anchor, Sun, Moon, Bell, LogOut, Search, User, Menu } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { api } from '../../services/api'
import { alertsFor } from '../../data/weather'
import { portInfo } from '../../data/ports'
export const nav = [['Overview',''],['Fleet Management','fleet'],['Voyages','voyages'],['Cargo Requests','cargo-requests'],['Cargo Management','cargo'],['Shipments','shipments'],['Vessel Tracking','tracking'],['Route Planning','routes'],['Port Coordination','ports'],['Risk & Weather','risk'],['Analytics & Reports','reports'],['Settings','settings']]
export default function Layout() {
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [navOpen, setNavOpen] = useState(false), [q, setQ] = useState(''), [data, setData] = useState(null), [menu, setMenu] = useState(null), [notes, setNotes] = useState([])
  const loadAll = () => Promise.all([api.getVessels(), api.getVoyages(), api.getCargo(), api.getNotices()]).then(([v, vy, cg, nt]) => { setData({ v, vy, cg }); setNotes([...nt.map(n => ({ id: n.id, text: n.text })), ...alertsFor(vy).map(a => ({ id: a.id, text: `${a.severity}: ${a.warning} near ${a.location} (${a.vessel})` }))]) })
  useEffect(() => { loadAll() }, [menu])
  const t = q.trim().toLowerCase(), has = (s) => s.toLowerCase().includes(t)
  const results = !t || !data ? [] : [
    ...data.v.filter(x => has(x.name + x.imo)).map(x => ['Vessel', x.name, 'fleet']),
    ...data.vy.filter(x => has(x.id + x.vessel + x.from + x.to)).map(x => ['Voyage', `${x.id} · ${x.vessel}`, 'voyages']),
    ...data.cg.filter(x => has(x.id + x.owner + x.vessel)).map(x => ['Shipment', `${x.id} · ${x.owner}`, 'shipments']),
    ...portInfo.filter(x => has(x.name)).map(x => ['Port', x.name, 'ports'])].slice(0, 8)
  return (
    <div className="flex min-h-screen">
      <aside className={`w-60 shrink-0 border-r border-line bg-surface p-3 ${navOpen ? 'fixed inset-y-0 left-0 z-[1100] block' : 'hidden'} md:static md:block`}>
        <div className="flex items-center gap-2 px-2 py-3 font-semibold"><Anchor className="text-brand" size={20}/>Coastal Chain</div>
        <nav className="mt-2 space-y-1">{nav.map(([l, to]) => (
          <NavLink key={to} to={to} onClick={() => setNavOpen(false)} end={to === ''} className={({ isActive }) => `block rounded-md px-3 py-2 text-sm ${isActive ? 'bg-brand text-on-brand' : 'text-muted hover:bg-bg'}`}>{l}</NavLink>))}</nav>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2 relative z-[900]">
          <button className="btn-ghost md:hidden" aria-label="Menu" onClick={() => setNavOpen(o => !o)}><Menu size={16}/></button>
          <div className="relative flex-1 max-w-3xl"><Search size={16} className="absolute left-3 top-2.5 text-muted"/><input className="input pl-9" placeholder="Search vessels, voyages, shipments, ports" value={q} onChange={e => setQ(e.target.value)}/>
            {t && <div className="absolute left-0 right-0 top-11 card p-1 shadow-lg">{results.length === 0 ? <p className="p-2 text-sm text-muted">No matches for “{q}”.</p> : results.map(([k, l, to], i) => <Link key={i} to={to} onClick={() => setQ('')} className="block rounded px-2 py-1.5 text-sm hover:bg-bg"><span className="text-muted">{k}</span> · {l}</Link>)}</div>}</div>
          <div className="relative"><button className="btn-ghost" aria-label="Notifications" onClick={() => setMenu(menu === 'n' ? null : 'n')}><Bell size={16}/>{notes.length > 0 && <span className="text-xs">{notes.length}</span>}</button>
            {menu === 'n' && <div className="absolute right-0 top-11 w-80 card p-2 shadow-lg max-h-96 overflow-y-auto">{notes.length === 0 ? <p className="p-2 text-sm text-muted">You’re all caught up.</p> : notes.map(n => <p key={n.id} className="border-b border-line p-2 text-sm last:border-0">{n.text}</p>)}</div>}</div>
          <button className="btn-ghost" onClick={toggle} aria-label="Toggle theme">{theme === 'light' ? <Moon size={16}/> : <Sun size={16}/>}</button>
          <div className="relative"><button className="btn-ghost" aria-label="Profile" onClick={() => setMenu(menu === 'u' ? null : 'u')}><User size={16}/></button>
            {menu === 'u' && <div className="absolute right-0 top-11 w-56 card p-2 shadow-lg text-sm"><div className="p-2"><div className="font-medium">Ananya Shetty</div><div className="text-muted">Admin · Konkan Maritime Ltd</div></div><Link to="settings" onClick={() => setMenu(null)} className="block rounded p-2 hover:bg-bg">Company settings</Link></div>}</div>
          <button className="btn-ghost" onClick={() => navigate('/login')}><LogOut size={16}/>Logout</button>
        </header>
        <main className="p-4 md:p-6"><Outlet/></main>
      </div>
    </div>)
}
