import { NavLink } from 'react-router-dom';
import { Anchor, X } from 'lucide-react';
import { NAV } from './nav';
import { useApp } from '../../context/AppContext';

export default function Sidebar({ open, onClose }) {
  const { notifications } = useApp();
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink-black-950/60 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-side text-side-fg transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-eggshell-400 text-ink-black-950"><Anchor size={20} aria-hidden /></span>
            <div className="leading-tight"><p className="font-display text-base font-semibold">Coastal Chain</p><p className="text-xs text-dusty-denim-300">Cargo Owner</p></div>
          </div>
          <button className="rounded p-1 lg:hidden" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === ''} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg border-l-2 px-3 py-2 text-sm transition ${isActive ? 'border-eggshell-400 bg-side-hover font-medium text-eggshell-100' : 'border-transparent text-side-fg/80 hover:bg-side-hover/60'}`}>
              <Icon size={17} aria-hidden /><span className="flex-1">{label}</span>
              {to === 'notifications' && unread > 0 && <span className="rounded-full bg-eggshell-400 px-1.5 text-xs font-semibold text-ink-black-950">{unread}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
