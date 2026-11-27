import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, Search, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';

export default function TopBar({ onMenu, onLogout }) {
  const { cargo, shipments, requests, notifications, user } = useApp();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const hit = (...f) => f.some((x) => String(x).toLowerCase().includes(t));
    return [
      ...cargo.filter((c) => hit(c.id, c.name, c.category)).map((c) => ({ key: c.id, label: c.name, sub: `Cargo · ${c.id}`, to: `cargo?q=${encodeURIComponent(c.id)}` })),
      ...shipments.filter((s) => hit(s.id, s.vessel)).map((s) => ({ key: s.id, label: `${s.id} · ${s.vessel}`, sub: `Shipment · ${s.status}`, to: `shipments?q=${encodeURIComponent(s.id)}` })),
      ...requests.filter((r) => hit(r.id)).map((r) => ({ key: r.id, label: r.id, sub: `Request · ${r.status}`, to: `requests?q=${encodeURIComponent(r.id)}` })),
    ].slice(0, 7);
  }, [q, cargo, shipments, requests]);

  const go = (to) => { setQ(''); nav(to); };
  const btn = 'relative rounded-lg p-2 text-muted hover:bg-surface2 hover:text-ink';

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:px-8">
      <button className={`${btn} lg:hidden`} onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>
      <div className="relative max-w-md flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input className="input pl-9" placeholder="Search cargo, shipments, requests" aria-label="Global search" value={q} onChange={(e) => setQ(e.target.value)} />
        {q.trim() && (
          <ul className="card absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden shadow-lg">
            {results.length === 0 && <li className="px-4 py-3 text-sm text-muted">No results for “{q}”.</li>}
            {results.map((r) => (
              <li key={r.key}><button className="block w-full px-4 py-2.5 text-left hover:bg-surface2" onClick={() => go(r.to)}><span className="block text-sm font-medium">{r.label}</span><span className="text-xs text-muted">{r.sub}</span></button></li>
            ))}
          </ul>
        )}
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button className={btn} onClick={() => nav('notifications')} aria-label={`Notifications, ${unread} unread`}>
          <Bell size={19} />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-primary-fg">{unread}</span>}
        </button>
        <button className={btn} onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} className="ml-1 flex items-center gap-2 rounded-lg p-1.5 hover:bg-surface2" aria-haspopup="menu" aria-expanded={menu}>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-fg">{user.name[0]}</span>
            <span className="hidden text-left leading-tight sm:block"><span className="block text-sm font-medium">{user.name}</span><span className="text-xs text-muted">{user.role}</span></span>
          </button>
          {menu && (
            <div className="card absolute right-0 mt-1 w-44 overflow-hidden shadow-lg" role="menu">
              <button role="menuitem" className="flex w-full items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface2" onClick={() => { setMenu(false); nav('settings'); }}>Profile and company</button>
              <button role="menuitem" className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-danger hover:bg-surface2" onClick={onLogout}><LogOut size={15} />Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
