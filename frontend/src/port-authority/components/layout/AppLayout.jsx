import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import Toasts from './Toasts.jsx';
import ErrorBoundary from '../common/ErrorBoundary.jsx';
import { ErrorState, Loading } from '../common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';

export default function AppLayout({ module }) {
  const { db, error, load, reset, portId } = usePort();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggle = () => setCollapsed((c) => !c);

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-2">Skip to content</a>
      <Sidebar module={module} collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar module={module} onMenu={() => setMobileOpen(true)} />
        <main id="main" className="flex-1 p-3 sm:p-5">
          {error ? <ErrorState message={error} onRetry={load} onReset={reset} /> : !db ? <Loading /> : (
            <ErrorBoundary key={`${pathname}-${portId}`}><div key={portId}><Outlet /></div></ErrorBoundary>
          )}
        </main>
      </div>
      <Toasts />
    </div>
  );
}
