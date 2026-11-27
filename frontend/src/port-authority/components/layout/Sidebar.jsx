import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Waves, X } from 'lucide-react';
import { cx } from '../common/ui.jsx';

export default function Sidebar({ module, collapsed, onToggle, mobileOpen, onClose }) {
  const hideText = collapsed ? 'lg:sr-only' : '';
  return (
    <>
      {mobileOpen && <button type="button" aria-label="Close menu" className="fixed inset-0 z-[1100] bg-black/50 lg:hidden" onClick={onClose} />}
      <aside className={cx('fixed inset-y-0 left-0 z-[1200] w-64 shrink-0 flex-col bg-nav text-nav-fg lg:sticky lg:top-0 lg:flex lg:h-dvh', mobileOpen ? 'flex' : 'hidden', collapsed ? 'lg:w-16' : 'lg:w-60')}>
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <Waves size={24} className="shrink-0 text-eggshell-300" aria-hidden />
          <div className={cx('leading-tight', hideText)}>
            <div className="font-display text-base font-semibold text-white">Coastal Chain Intelligence</div>
            <div className="text-xs">{module.name}</div> 
          </div>
          <button type="button" aria-label="Close menu" className="ml-auto lg:hidden" onClick={onClose}><X size={18} aria-hidden /></button>
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto py-2">
          {module.routes.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === ''} onClick={onClose} title={label}
              className={({ isActive }) => cx('flex items-center gap-3 border-l-3 px-4 py-2', isActive ? 'border-eggshell-400 bg-nav-active font-semibold text-white' : 'border-transparent hover:bg-nav-active hover:text-white')}>
              <Icon size={18} className="shrink-0" aria-hidden />
              <span className={hideText}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} className="hidden items-center gap-3 border-t border-white/10 px-5 py-3 hover:text-white lg:flex">
          {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
          <span className={hideText}>{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
        </button>
      </aside>
    </>
  );
}
