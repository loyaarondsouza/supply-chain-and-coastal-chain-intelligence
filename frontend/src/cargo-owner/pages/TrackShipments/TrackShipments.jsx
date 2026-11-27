import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, Circle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Card, EmptyState, PageHeader } from '../../components/common/ui';
import ShipmentMap from '../../components/maps/ShipmentMap';
import { SHIPMENT_STATUSES } from '../../data/constants';
import { portById } from '../../data/ports';
import { pointAt } from '../../utils/geo';
import { fmtDateTime } from '../../utils/format';

const MILESTONES = [
  ['Scheduled', 'Booking confirmed'], ['Loading', 'Cargo loading'], ['In transit', 'Vessel underway'], ['Unloading', 'Cargo unloading'], ['Delivered', 'Delivered'],
];

export default function TrackShipments() {
  const { shipments, cargo, notifications } = useApp();
  const [params, setParams] = useSearchParams();
  const active = useMemo(() => shipments.filter((s) => s.status !== 'Delivered'), [shipments]);
  const cur = shipments.find((s) => s.id === params.get('id')) ?? active[0];

  if (!shipments.length) return <><PageHeader title="Track Shipments" /><Card pad={false}><EmptyState title="No shipments to track" text="Tracking starts once a shipping company accepts a request." /></Card></>;

  const idx = SHIPMENT_STATUSES.indexOf(cur.status);
  const pos = pointAt(cur.route, cur.progress);
  const cargoItem = cargo.find((c) => c.id === cur.cargoId);
  const alerts = notifications.filter((n) => n.type === 'delay' && n.body && (n.title.includes(cur.id) || n.link === '/track')).slice(0, 2);
  const loadState = cur.status === 'Loading' ? 'Loading in progress' : idx > 1 ? 'Loading complete' : 'Not started';
  const unloadState = cur.status === 'Unloading' ? 'Unloading in progress' : idx > 3 ? 'Unloading complete' : 'Not started';

  return (
    <>
      <PageHeader title="Track Shipments" subtitle="Live position of vessels carrying your cargo. Positions are simulated until the backend is connected." />
      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <Card title="Your shipments" pad={false}>
          <ul className="divide-y divide-line">
            {shipments.map((s) => (
              <li key={s.id}>
                <button onClick={() => setParams({ id: s.id })} aria-current={s.id === cur.id} className={`w-full px-5 py-3 text-left hover:bg-surface2 ${s.id === cur.id ? 'bg-surface2' : ''}`}>
                  <div className="flex items-center justify-between"><span className="text-sm font-medium">{s.id}</span><Badge>{s.status}</Badge></div>
                  <p className="mt-0.5 text-xs text-muted">{s.vessel} · {portById(s.source).city} → {portById(s.destination).city}</p>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-5">
          <Card pad={false}><ShipmentMap shipment={cur} /></Card>
          {cur.flags.delayed && cur.status !== 'Delivered' && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" /><p><strong>Delay:</strong> ETA moved by {cur.delayHours} hours. {alerts[0]?.body}</p>
            </div>
          )}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title={cur.vessel}>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted">Cargo</dt><dd>{cargoItem?.name}</dd></div>
                <div><dt className="text-muted">Status</dt><dd>{cur.status}</dd></div>
                <div><dt className="text-muted">Position</dt><dd>{pos[0].toFixed(2)}°N, {pos[1].toFixed(2)}°E</dd></div>
                <div><dt className="text-muted">Estimated arrival</dt><dd>{fmtDateTime(cur.eta)}</dd></div>
                <div><dt className="text-muted">Source</dt><dd>{portById(cur.source).name}</dd></div>
                <div><dt className="text-muted">Destination</dt><dd>{portById(cur.destination).name}</dd></div>
                <div><dt className="text-muted">Loading</dt><dd>{loadState}</dd></div>
                <div><dt className="text-muted">Unloading</dt><dd>{unloadState}</dd></div>
              </dl>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs text-muted"><span>Voyage progress</span><span>{Math.round(cur.progress)}% of {cur.distanceNm} nm</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuenow={Math.round(cur.progress)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-accent transition-all duration-700" style={{ width: `${cur.progress}%` }} /></div>
              </div>
            </Card>
            <Card title="Milestones">
              <ol className="space-y-3">
                {MILESTONES.map(([st, label], i) => {
                  const done = i < idx || cur.status === 'Delivered', now = i === idx && cur.status !== 'Delivered';
                  return (
                    <li key={st} className="flex items-center gap-3 text-sm">
                      <span className={`grid h-6 w-6 place-items-center rounded-full ${done ? 'bg-success/15 text-success' : now ? 'bg-accent/20 text-accent' : 'bg-surface2 text-muted'}`}>{done ? <Check size={14} /> : <Circle size={10} />}</span>
                      <span className={done || now ? 'font-medium' : 'text-muted'}>{label}</span>{now && <span className="text-xs text-muted">now</span>}
                    </li>
                  );
                })}
              </ol>
            </Card>
          </div>
          <Card title="Tracking history">
            <ol className="space-y-2 border-l border-line pl-4">
              {[...cur.history].reverse().map((h, i) => <li key={i} className="text-sm"><span className="font-medium">{h.event}</span> <span className="text-muted">· {fmtDateTime(h.at)}</span></li>)}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
