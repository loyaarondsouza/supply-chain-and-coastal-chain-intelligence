
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';

import GlobalSearch from './GlobalSearch.jsx';
import FormModal from '../forms/FormModal.jsx';
import { ConfirmDialog } from '../common/Modal.jsx';
import { Badge, Button, EmptyState, IconButton } from '../common/ui.jsx';

import { usePort, useSession } from '../../context/PortContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

import { MANAGED_PORTS } from '../../data/ports.js';
import { detectRisks } from '../../services/insights.js';
import { byPort } from '../../services/selectors.js';
import { dateTime } from '../../utils/format.js';

function Popover({ label, trigger, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const away = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };

    const esc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);

    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        title={label}
        onClick={() => setOpen(!open)}
        className="relative flex h-9 items-center gap-2 rounded border border-transparent px-2 hover:border-line hover:bg-surface-2"
      >
        {trigger}
      </button>

      {open && (
        <div className="absolute right-0 z-[1000] mt-1 w-80 max-w-[85vw] rounded-md border border-line bg-surface shadow-lg">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { db, portId, settings, run } = usePort();

  const items = db
    ? [
        ...detectRisks(db, portId, Date.now(), settings)
          .filter((r) => !r.acknowledged)
          .map((r) => ({
            id: r.id,
            title: r.title,
            meta: r.category,
            severity: r.severity,
            to: `risks?id=${encodeURIComponent(r.id)}`,
          })),

        ...byPort(db.activity, portId)
          .slice(0, 6)
          .map((a) => ({
            id: a.id,
            title: a.message,
            meta: dateTime(a.time),
            to:
              a.kind === 'cargo'
                ? 'cargo'
                : a.kind === 'berth'
                  ? 'berths'
                  : a.kind === 'inventory'
                    ? 'inventory'
                    : 'vessels',
          })),
      ]
    : [];

  const unread = items.filter(
    (i) => !db.readNotifications.includes(i.id),
  );

  return (
    <Popover
      label={`Notifications, ${unread.length} unread`}
      trigger={
        <>
          <Bell size={18} aria-hidden />
          {unread.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-eggshell-400 px-1 text-[10px] font-bold text-eggshell-950">
              {unread.length}
            </span>
          )}
        </>
      }
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <strong>Notifications</strong>
            <Button
              variant="ghost"
              disabled={!unread.length}
              onClick={() =>
                run('markNotificationsRead', {
                  ids: unread.map((i) => i.id),
                })
              }
            >
              Mark all read
            </Button>
          </div>

          <ul className="max-h-96 overflow-y-auto">
            {!items.length && (
              <li>
                <EmptyState title="Nothing to report" />
              </li>
            )}

            {items.map((i) => (
              <li
                key={i.id}
                className={`border-b border-line last:border-0 ${
                  db.readNotifications.includes(i.id)
                    ? ''
                    : 'bg-highlight'
                }`}
              >
                <Link
                  to={i.to}
                  className="block px-3 py-2 hover:underline"
                  onClick={() => {
                    run('markNotificationsRead', { ids: [i.id] });
                    close();
                  }}
                >
                  {i.severity && <Badge value={i.severity} />}
                  <div>{i.title}</div>
                  <div className="text-xs text-muted">{i.meta}</div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Popover>
  );
}

export default function Topbar({ module, onMenu }) {
  const { portId, setPortId, db, notify } = usePort();
  const { user, setUser } = useSession();
  const { theme, toggle } = useTheme();

  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [dialog, setDialog] = useState(null);

  return (
    <header className="sticky top-0 z-[900] flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
      <IconButton
        label="Open menu"
        icon={Menu}
        onClick={onMenu}
        className="lg:hidden"
      />

      <div className="order-last w-full md:order-none md:w-auto md:max-w-3xl md:flex-1">
        {db && <GlobalSearch />}
      </div>

      <div className="ml-auto flex items-center gap-1">
        {db && <Notifications />}

        <IconButton
          label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          icon={theme === 'dark' ? Sun : Moon}
          onClick={toggle}
        />

        <Popover
          label="User profile"
          trigger={
            <>
              <UserRound size={18} aria-hidden />
              <span className="hidden xl:inline">{user.name}</span>
            </>
          }
        >
          {(close) => (
            <div className="p-3">
              <div className="font-semibold">{user.name}</div>
              <div className="text-muted">{user.role}</div>
              <div className="text-muted">{user.email}</div>

              <Button
                className="mt-3 w-full"
                onClick={() => {
                  close();
                  setDialog('profile');
                }}
              >
                Edit profile
              </Button>
            </div>
          )}
        </Popover>

        <IconButton
          label="Log out"
          icon={LogOut}
          onClick={() => setDialog('logout')}
        />
      </div>

      {dialog === 'profile' && (
        <FormModal
          title="Edit profile"
          submitLabel="Save profile"
          initial={user}
          onClose={() => setDialog(null)}
          fields={[
            { name: 'name', label: 'Name', full: true },
            { name: 'role', label: 'Role', full: true },
            { name: 'email', label: 'Email', type: 'email', full: true },
          ]}
          onSubmit={async (v) => {
            if (!/^\S+@\S+\.\S+$/.test(v.email)) {
              throw Object.assign(
                new Error('Check the highlighted fields.'),
                {
                  fields: {
                    email: 'Enter a valid email address.',
                  },
                },
              );
            }

            setUser({
              name: v.name.trim(),
              role: v.role.trim(),
              email: v.email.trim(),
            });

            notify('Profile saved');
          }}
        />
      )}

      {dialog === 'logout' && (
        <ConfirmDialog
          title="Log out"
          message={`Log out of the ${module.name} console?`}
          confirmLabel="Log out"
          onConfirm={() => {
            setDialog(null);
            navigate('/login');
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </header>
  );
}
