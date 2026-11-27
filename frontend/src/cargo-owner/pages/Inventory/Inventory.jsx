import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Boxes, Clock, Warehouse } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import { useChartTheme } from '../../hooks/useChartTheme';
import { Badge, Card, PageHeader, Select, StatCard } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import { buildInventory, portFlow } from '../../utils/inventory';
import { ports, portName } from '../../data/ports';
import { fmtDate, fmtNum } from '../../utils/format';

export default function Inventory() {
  const { cargo, requests, shipments } = useApp();
  const { colors, chrome } = useChartTheme();
  const [port, setPort] = useState('');
  const [view, setView] = useState('');
  const all = useMemo(() => buildInventory({ cargo, requests }), [cargo, requests]);
  const flow = useMemo(() => portFlow(shipments), [shipments]);
  const rows = all.filter((r) => (!port || r.port === port) && (!view || (view === 'awaiting' ? r.awaiting : view === 'alerts' ? r.alerts.length > 0 : !r.awaiting)));

  const byPort = ports.map((p) => ({ name: p.id, 'In storage': Math.round(all.filter((r) => r.port === p.id).reduce((t, r) => t + r.tons, 0)), Incoming: Math.round(flow[p.id]?.in ?? 0), Outgoing: Math.round(flow[p.id]?.out ?? 0) })).filter((d) => d['In storage'] || d.Incoming || d.Outgoing);
  const alertCount = all.reduce((t, r) => t + r.alerts.length, 0);
  const tip = { contentStyle: { background: chrome.tipBg, border: `1px solid ${chrome.tipBorder}`, borderRadius: 8, color: chrome.text } };

  const cols = [
    { key: 'name', label: 'Cargo', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.category}</p></div>, searchValue: (r) => `${r.name} ${r.category}` },
    { key: 'port', label: 'Port and location', render: (r) => <div><p>{portName(r.port)}</p><p className="text-xs text-muted">{r.location}</p></div>, searchValue: (r) => `${portName(r.port)} ${r.location}` },
    { key: 'quantity', label: 'Quantity', render: (r) => `${fmtNum(r.quantity)} ${r.unit}` },
    { key: 'available', label: 'Available', render: (r) => fmtNum(r.available) },
    { key: 'reserved', label: 'Reserved', render: (r) => fmtNum(r.reserved) },
    { key: 'daysStored', label: 'Stored', render: (r) => <span>{r.daysStored} d <span className="text-xs text-muted">of {r.freeDays} free</span></span> },
    { key: 'since', label: 'Since', render: (r) => fmtDate(r.storedSince), sortValue: (r) => r.storedSince },
    { key: 'state', label: 'Transport', sortValue: (r) => (r.awaiting ? 0 : 1), render: (r) => (r.awaiting ? <Badge tone="warning">Awaiting transport</Badge> : <Badge tone="success">Fully reserved</Badge>) },
    { key: 'alerts', label: 'Alerts', sortable: false, render: (r) => (r.alerts.length ? <ul className="space-y-1">{r.alerts.map((a) => <li key={a}><Badge tone="danger">{a}</Badge></li>)}</ul> : <span className="text-muted">None</span>) },
  ];

  return (
    <>
      <PageHeader title="Inventory" subtitle="Your cargo held at ports. Port stock figures are mock data until the backend is connected." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Stored items" value={all.length} icon={Warehouse} />
        <StatCard label="Awaiting transport" value={all.filter((r) => r.awaiting).length} icon={Boxes} tone="warning" />
        <StatCard label="Incoming (t)" value={fmtNum(Object.values(flow).reduce((t, f) => t + f.in, 0))} icon={ArrowDownToLine} />
        <StatCard label="Outgoing (t)" value={fmtNum(Object.values(flow).reduce((t, f) => t + f.out, 0))} icon={ArrowUpFromLine} />
        <StatCard label="Storage alerts" value={alertCount} icon={alertCount ? AlertTriangle : Clock} tone={alertCount ? 'danger' : 'neutral'} />
      </div>
      <Card title="Tonnage by port" className="my-5">
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={byPort}><CartesianGrid stroke={chrome.grid} vertical={false} /><XAxis dataKey="name" stroke={chrome.axis} fontSize={12} /><YAxis stroke={chrome.axis} fontSize={12} width={45} />
            <Tooltip {...tip} cursor={{ fill: chrome.grid, opacity: 0.4 }} formatter={(v) => `${fmtNum(v)} t`} />
            <Bar dataKey="In storage" fill={colors[0]} radius={[4, 4, 0, 0]} /><Bar dataKey="Incoming" fill={colors[1]} radius={[4, 4, 0, 0]} /><Bar dataKey="Outgoing" fill={colors[2]} radius={[4, 4, 0, 0]} /></BarChart>
        </ResponsiveContainer>
      </Card>
      <DataTable columns={cols} rows={rows} emptyTitle="No stock at ports" emptyText="Cargo appears here when it is held at a port."
        filters={<>
          <div className="w-52"><Select aria-label="Filter by port" value={port} onChange={(e) => setPort(e.target.value)} placeholder="All ports" options={ports.map((p) => ({ value: p.id, label: p.name }))} /></div>
          <div className="w-48"><Select aria-label="Filter by state" value={view} onChange={(e) => setView(e.target.value)} placeholder="All stock" options={[{ value: 'awaiting', label: 'Awaiting transport' }, { value: 'reserved', label: 'Fully reserved' }, { value: 'alerts', label: 'With alerts' }]} /></div>
        </>} />
    </>
  );
}
