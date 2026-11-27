import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, CloudRain, FileText, PackageCheck, Ship, TimerReset } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, Card, EmptyState, PageHeader } from '../../components/common/ui';
import { timeAgo } from '../../utils/format';

const ICON = { request: FileText, shipment: Ship, delay: TimerReset, weather: CloudRain, delivery: PackageCheck };
const TONE = { request: 'text-info', shipment: 'text-info', delay: 'text-danger', weather: 'text-warning', delivery: 'text-success' };

export default function Notifications() {
  const { notifications, markRead, markAllRead } = useApp();
  const [tab, setTab] = useState('all');
  const list = notifications.filter((n) => tab === 'all' || !n.read);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <>
      <PageHeader title="Notifications" subtitle={`${unread} unread`} actions={<Button variant="secondary" icon={CheckCheck} disabled={!unread} onClick={markAllRead}>Mark all as read</Button>} />
      <div className="mb-4 flex gap-2" role="tablist">
        {[['all', 'All'], ['unread', 'Unread']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === k ? 'border-primary bg-primary text-primary-fg' : 'border-line text-muted hover:bg-surface2'}`}>{l}</button>
        ))}
      </div>
      <Card pad={false}>
        {list.length === 0 ? <EmptyState title={tab === 'unread' ? 'You are all caught up' : 'No notifications'} text="Request updates, vessel movements and delay or weather alerts will appear here." /> : (
          <ul className="divide-y divide-line">
            {list.map((n) => {
              const Icon = ICON[n.type] ?? Ship;
              return (
                <li key={n.id} className={`flex items-start gap-4 px-5 py-4 ${n.read ? '' : 'bg-accent/5'}`}>
                  <Icon size={20} className={`mt-0.5 shrink-0 ${TONE[n.type]}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${n.read ? '' : 'font-semibold'}`}>{n.title}</p>
                    <p className="text-sm text-muted">{n.body}</p>
                    <p className="mt-1 text-xs text-muted">{timeAgo(n.at)}{n.link && n.link !== '/notifications' && <> · <Link className="underline" to={n.link} onClick={() => markRead(n.id)}>View details</Link></>}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => markRead(n.id, !n.read)}>{n.read ? 'Mark unread' : 'Mark read'}</Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
