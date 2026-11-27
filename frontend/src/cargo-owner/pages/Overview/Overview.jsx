import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FileText, IndianRupee, Package, Ship, TimerReset, Warehouse } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { useApp } from '../../context/AppContext';
import { useChartTheme } from '../../hooks/useChartTheme';
import { Badge, Card, EmptyState, PageHeader, StatCard } from '../../components/common/ui';
import { monthly } from '../../data/mock';
import { SHIPMENT_STATUSES } from '../../data/constants';
import { portById } from '../../data/ports';
import { fmtDate, fmtINR, fmtNum, timeAgo } from '../../utils/format';

export default function Overview() {
  const { cargo, requests, shipments, notifications } = useApp();
  const { colors, chrome } = useChartTheme();
  const active = requests.filter((r) => ['Submitted', 'Under review', 'Accepted'].includes(r.status)).length;
  const pending = requests.filter((r) => ['Draft', 'Submitted', 'Under review'].includes(r.status)).length;
  const inTransit = shipments.filter((s) => ['Loading', 'In transit', 'Unloading'].includes(s.status)).length;
  const delivered = shipments.filter((s) => s.status === 'Delivered').length;
  const delayed = shipments.filter((s) => s.flags.delayed && s.status !== 'Delivered').length;
  const stored = cargo.filter((c) => c.status === 'Stored at port').length;
  const spend = shipments.reduce((t, s) => t + s.cost, 0);

  const statusData = SHIPMENT_STATUSES.map((s) => ({ name: s, value: shipments.filter((x) => x.status === s).length })).filter((d) => d.value);
  const catData = Object.entries(cargo.reduce((m, c) => ({ ...m, [c.category]: (m[c.category] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value }));
  const tip = { contentStyle: { background: chrome.tipBg, border: `1px solid ${chrome.tipBorder}`, borderRadius: 8, color: chrome.text } };
  const upcoming = shipments.filter((s) => s.status !== 'Delivered').sort((a, b) => new Date(a.eta) - new Date(b.eta)).slice(0, 4);
  const recent = shipments.flatMap((s) => s.history.map((h) => ({ ...h, id: s.id, vessel: s.vessel }))).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 5);
  const unread = notifications.filter((n) => !n.read).slice(0, 4);

  return (
    <>
      <PageHeader title="Overview" subtitle="Your cargo, requests and shipments at a glance." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered cargo" value={cargo.length} icon={Package} />
        <StatCard label="Active requests" value={active} icon={FileText} />
        <StatCard label="Pending requests" value={pending} icon={Clock} tone="warning" />
        <StatCard label="Shipments in transit" value={inTransit} icon={Ship} />
        <StatCard label="Completed shipments" value={delivered} icon={CheckCircle2} tone="success" />
        <StatCard label="Cargo stored at ports" value={stored} icon={Warehouse} tone="neutral" />
        <StatCard label="Delayed shipments" value={delayed} icon={TimerReset} tone={delayed ? 'danger' : 'neutral'} />
        <StatCard label="Transportation expenses" value={fmtINR(spend)} hint="Simulated estimates" icon={IndianRupee} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Shipment status">
          {statusData.length === 0 ? <EmptyState title="No shipments yet" /> : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2} stroke="none">{statusData.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}</Pie><Tooltip {...tip} /><Legend wrapperStyle={{ color: chrome.axis, fontSize: 12 }} /></PieChart>
            </ResponsiveContainer>)}
        </Card>
        <Card title="Cargo by category">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={catData} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid stroke={chrome.grid} horizontal={false} /><XAxis type="number" allowDecimals={false} stroke={chrome.axis} fontSize={12} />
              <YAxis type="category" dataKey="name" width={110} stroke={chrome.axis} fontSize={11} tickFormatter={(v) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)} />
              <Tooltip {...tip} cursor={{ fill: chrome.grid, opacity: 0.4 }} /><Bar dataKey="value" name="Cargo records" fill={colors[0]} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Monthly cargo movement (tons)">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthly}>
              <CartesianGrid stroke={chrome.grid} vertical={false} /><XAxis dataKey="m" stroke={chrome.axis} fontSize={12} /><YAxis stroke={chrome.axis} fontSize={12} width={42} />
              <Tooltip {...tip} formatter={(v) => `${fmtNum(v)} t`} /><Area dataKey="moved" name="Moved" stroke={colors[1]} fill={colors[1]} fillOpacity={0.25} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Upcoming deliveries" action={<Link className="text-sm text-primary underline" to="track">Track</Link>} pad={false}>
          {upcoming.length === 0 ? <EmptyState title="No deliveries scheduled" /> : (
            <ul className="divide-y divide-line">{upcoming.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div><p className="font-medium">{s.id} · {portById(s.destination).city}</p><p className="text-xs text-muted">ETA {fmtDate(s.eta)}</p></div><Badge>{s.flags.delayed ? 'Delayed' : s.status}</Badge>
              </li>))}</ul>)}
        </Card>
        <Card title="Recent shipment activity" pad={false}>
          {recent.length === 0 ? <EmptyState title="No activity yet" /> : (
            <ul className="divide-y divide-line">{recent.map((r, i) => (
              <li key={i} className="px-5 py-3 text-sm"><p className="font-medium">{r.event}</p><p className="text-xs text-muted">{r.id} · {r.vessel} · {timeAgo(r.at)}</p></li>))}</ul>)}
        </Card>
        <Card title="Active notifications" action={<Link className="text-sm text-primary underline" to="notifications">View all</Link>} pad={false}>
          {unread.length === 0 ? <EmptyState title="You are all caught up" /> : (
            <ul className="divide-y divide-line">{unread.map((n) => (
              <li key={n.id} className="px-5 py-3 text-sm"><p className="font-medium">{n.title}</p><p className="line-clamp-2 text-xs text-muted">{n.body}</p></li>))}</ul>)}
        </Card>
      </div>
    </>
  );
}
