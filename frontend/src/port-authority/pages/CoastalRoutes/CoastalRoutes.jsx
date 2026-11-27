import { useState } from 'react';
import PortMap from '../../components/maps/PortMap.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import VesselDetails from '../../components/common/VesselDetails.jsx';
import { Badge, Button, Details, EmptyState, PageHeader, Panel } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { PORTS, ROUTES, portById } from '../../data/ports.js';
import { offTrackNm, pathLength } from '../../utils/geo.js';
import { weatherSeverity } from '../../services/insights.js';
import { useDetail } from '../../hooks/useDetail.js';

const SERVICE_SPEED = 13;
/* Sample sea conditions by route; replace with a marine weather feed. */
const ROUTE_WEATHER = {
  'kandla-mumbai': [16, 1.2], 'mumbai-mormugao': [24, 2.3], 'mormugao-mangalore': [27, 2.7], 'mangalore-kochi': [29, 3.1], 'mumbai-kochi': [28, 2.8],
  'kochi-tuticorin': [31, 3.4], 'tuticorin-chennai': [18, 1.6], 'kochi-chennai': [26, 2.6], 'chennai-vizag': [17, 1.4], 'vizag-paradip': [14, 1.1], 'paradip-haldia': [12, 0.9],
};

export default function CoastalRoutes() {
  const { db, portId } = usePort();
  const [selected, select] = useDetail();
  const [vesselId, setVesselId] = useState(null);
  const underway = db.vessels.filter((v) => v.status === 'incoming' || v.status === 'departing');

  const routes = ROUTES.map((r) => {
    const [windKn, waveM] = ROUTE_WEATHER[r.id];
    const sea = weatherSeverity({ windKn, waveM, rainMm: 0 });
    const vessels = underway.filter((v) => v.routeId === r.id);
    const distance = pathLength(r.path);
    const alerts = [
      ...(sea === 'High' || sea === 'Critical' ? [`${sea} sea state: ${windKn} kn wind, ${waveM} m waves`] : []),
      ...vessels.filter((v) => offTrackNm(v.position, v.path) > 12).map((v) => `${v.name} is off the planned track`),
    ];
    const status = sea === 'Critical' ? 'Critical' : alerts.length ? 'High' : sea ? 'Medium' : 'Low';
    return { ...r, name: `${portById(r.from).name} – ${portById(r.to).name}`, windKn, waveM, vessels, distance, hours: distance / SERVICE_SPEED, alerts, status };
  });
  const route = routes.find((r) => r.id === selected);
  const color = (r) => (r.status === 'Critical' ? 'var(--critical)' : r.status === 'High' ? 'var(--serious)' : 'var(--series-1)');
  const disrupted = routes.filter((r) => r.alerts.length);

  return (
    <div className="space-y-4">
      <PageHeader title="Coastal routes" description="Select a route on the map or in the table. Distances follow approximate offshore waypoints and are not for navigation." />
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <Panel flush>
          <PortMap label="Coastal shipping routes" center={[15, 80]} zoom={5} height={560}
            lines={routes.map((r) => ({ id: r.id, path: r.path, color: color(r), weight: r.id === selected ? 6 : 2, dashed: r.alerts.length > 0, label: `${r.name}, ${Math.round(r.distance)} nm`, onClick: () => select(r.id) }))}
            ports={PORTS.map((p) => ({ ...p, color: p.id === portId ? 'var(--series-2)' : undefined }))}
            vessels={underway.filter((v) => !route || v.routeId === route.id)} onSelect={setVesselId} />
          <p className="border-t border-line px-4 py-2 text-muted">Dashed routes have an alert. Orange marks high and red marks critical conditions.</p>
        </Panel>
        <Panel title={route ? route.name : 'Route details'} actions={route && <Button variant="ghost" onClick={() => select(null)}>Clear</Button>}>
          {!route ? <EmptyState title="No route selected" hint="Choose a route to see distance, duration, weather and vessels." /> : (
            <>
              <Details items={[['Distance', `${Math.round(route.distance)} nm`], [`Duration at ${SERVICE_SPEED} kn`, `${Math.round(route.hours)} h`], ['Wind', `${route.windKn} kn`], ['Waves', `${route.waveM} m`]]} />
              <h3 className="mt-4 font-semibold">Vessels on this route</h3>
              {!route.vessels.length && <p className="text-muted">No vessels underway.</p>}
              <ul>{route.vessels.map((v) => <li key={v.id}><button type="button" className="text-accent hover:underline" onClick={() => setVesselId(v.id)}>{v.name}</button> <span className="text-muted">to {portById(v.destination).name}</span></li>)}</ul>
              <h3 className="mt-4 font-semibold">Disruptions and alerts</h3>
              {route.alerts.length ? <ul className="list-disc pl-5">{route.alerts.map((a) => <li key={a}>{a}</li>)}</ul> : <p className="text-muted">No disruptions.</p>}
            </>
          )}
        </Panel>
      </div>
      <Panel title="Route disruptions" flush>
        {!disrupted.length ? <EmptyState title="All routes are clear" /> : <ul>{disrupted.map((r) => <li key={r.id} className="border-b border-line last:border-0"><button type="button" className="w-full px-4 py-2 text-left hover:bg-surface-2" onClick={() => select(r.id)}><Badge value={r.status} /> <strong className="ml-2">{r.name}</strong><span className="block text-muted">{r.alerts.join('. ')}</span></button></li>)}</ul>}
      </Panel>
      <Panel title="All routes" flush>
        <DataTable caption="Coastal routes" rows={routes} pageSize={12} onRowClick={(r) => select(r.id)} columns={[
          { key: 'name', label: 'Route' },
          { key: 'distance', label: 'Distance (nm)', numeric: true, render: (r) => Math.round(r.distance) },
          { key: 'hours', label: 'Duration (h)', numeric: true, render: (r) => Math.round(r.hours) },
          { key: 'windKn', label: 'Wind (kn)', numeric: true }, { key: 'waveM', label: 'Waves (m)', numeric: true },
          { key: 'vessels', label: 'Vessels', numeric: true, sort: (r) => r.vessels.length, render: (r) => r.vessels.length },
          { key: 'status', label: 'Risk', render: (r) => <Badge value={r.status} /> },
        ]} />
      </Panel>
      {vesselId && <VesselDetails vesselId={vesselId} onClose={() => setVesselId(null)} />}
    </div>
  );
}
