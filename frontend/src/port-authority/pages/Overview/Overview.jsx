import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TrendChart from '../../components/charts/TrendChart.jsx';
import QuayPlan from '../../components/maps/QuayPlan.jsx';
import VesselDetails from '../../components/common/VesselDetails.jsx';
import { Badge, EmptyState, PageHeader, Panel, Readings } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { dateTime, num, pct, sum } from '../../utils/format.js';

export default function Overview() {
  const { port } = usePort();
  const { metrics: m, series, berths, activeVessels, activity, risks } = usePortData();
  const [vesselId, setVesselId] = useState(null);
  const navigate = useNavigate();
  const days = series.slice(-14);
  const throughput = days.map((d) => ({ date: d.date, total: sum(Object.values(d.volumes)) }));
  const feed = (kind) => activity.filter((a) => a.kind === kind).slice(0, 5);
  const recentVessels = [...activeVessels].filter((v) => v.history.length).sort((a, b) => Date.parse(b.history.at(-1).time) - Date.parse(a.history.at(-1).time)).slice(0, 5);
  const alerts = risks.filter((r) => !r.acknowledged).slice(0, 5);

  return (
    <div className="space-y-4">
      <PageHeader title={`${port.name} overview`} description="Live position at the quay, anchorage and storage areas." />
      <section aria-label="Quay plan">
        <QuayPlan berths={berths} onSelect={(b) => navigate(`/berths?id=${b.id}`)} />
      </section>
      <Readings items={[
        { label: 'Registered vessels', value: m.totalVessels, to: '/vessels' },
        { label: 'Incoming', value: m.incoming, note: `${m.waiting} waiting at anchorage` },
        { label: 'Docked', value: m.docked },
        { label: 'Departing', value: m.departing },
        { label: 'Available berths', value: m.availableBerths, note: `${m.reservedBerths} reserved, ${m.maintenanceBerths} maintenance`, to: '/berths' },
        { label: 'Occupied berths', value: m.occupiedBerths, note: `${pct(m.berthUtilization)} of usable berths` },
        { label: 'Cargo handled, 30 days', value: `${num(m.handled30)} t`, note: `${num(m.handledToday)} t recorded today`, to: '/cargo' },
        { label: 'Warehouse utilisation', value: pct(m.warehouseUtilization), to: '/inventory' },
        { label: 'Congestion level', value: m.congestion, note: `Index ${m.congestionIndex} of 100`, to: '/congestion', highlight: true },
      ]} />
      <div className="grid gap-4 xl:grid-cols-3">
        <TrendChart title="Arrivals and departures" data={days} series={[{ key: 'arrivals', label: 'Arrivals', type: 'bar' }, { key: 'departures', label: 'Departures', type: 'bar' }]} unit="vessels" />
        <TrendChart title="Cargo throughput" data={throughput} series={[{ key: 'total', label: 'Tonnes', type: 'bar' }]} unit="t" />
        <TrendChart title="Berth utilisation" data={days} series={[{ key: 'berthUtilization', label: 'Utilisation', type: 'area' }]} unit="%" />
      </div>
      <p className="text-xs text-muted">The last point on each chart is today so far.</p>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Recent vessel activity" flush>
          <ul>
            {recentVessels.map((v) => (
              <li key={v.id} className="border-b border-line last:border-0">
                <button type="button" className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-surface-2" onClick={() => setVesselId(v.id)}>
                  <span><span className="block font-semibold">{v.name}</span><span className="text-xs text-muted">{v.history.at(-1).event}, {dateTime(v.history.at(-1).time)}</span></span>
                  <Badge value={v.status} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Recent cargo operations" actions={<Link className="text-accent hover:underline" to="cargo">All cargo</Link>} flush>
          {!feed('cargo').length && <EmptyState title="No cargo activity yet" />}
          <ul>{feed('cargo').map((a) => <li key={a.id} className="border-b border-line px-4 py-2 last:border-0"><div>{a.message}</div><div className="text-xs text-muted">{dateTime(a.time)}</div></li>)}</ul>
        </Panel>
        <Panel title="Active alerts" actions={<Link className="text-accent hover:underline" to="risks">All risks</Link>} flush>
          {!alerts.length && <EmptyState title="No open alerts" />}
          <ul>
            {alerts.map((r) => (
              <li key={r.id} className="border-b border-line last:border-0">
                <Link to={`/risks?id=${encodeURIComponent(r.id)}`} className="block px-4 py-2 hover:bg-surface-2"><Badge value={r.severity} /><div>{r.title}</div></Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      {vesselId && <VesselDetails vesselId={vesselId} onClose={() => setVesselId(null)} />}
    </div>
  );
}
