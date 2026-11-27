import { useState } from 'react';
import TrendChart from '../../components/charts/TrendChart.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import VesselDetails from '../../components/common/VesselDetails.jsx';
import { Badge, EmptyState, Meter, PageHeader, Panel, Readings, Segmented, cx } from '../../components/common/ui.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { waitingHoursOf } from '../../services/selectors.js';
import { dateTime, num, pct } from '../../utils/format.js';

const LEVELS = ['Low', 'Moderate', 'High', 'Critical'];
const RANGES = ['0–39', '40–59', '60–79', '80–100'];

export default function Congestion() {
  const { metrics: m, series, activeVessels, risks } = usePortData();
  const [days, setDays] = useState(30);
  const [vesselId, setVesselId] = useState(null);
  const waiting = activeVessels.filter((v) => v.status === 'waiting');
  const alerts = risks.filter((r) => ['Congestion', 'Vessel delay', 'Cargo handling', 'Storage shortage'].includes(r.category));

  return (
    <div className="space-y-4">
      <PageHeader title="Port congestion" description="A weighted index from berth, anchorage, handling and storage conditions." />
      <Panel title={`Current level: ${m.congestion}, index ${m.congestionIndex}`}>
        <ol className="grid grid-cols-4 gap-1" aria-label="Congestion scale">
          {LEVELS.map((l, i) => (
            <li key={l} aria-current={l === m.congestion ? 'true' : undefined} className={cx('border-t-4 px-2 py-2', l === m.congestion ? 'border-highlight-line bg-highlight font-semibold' : 'border-line text-muted')}>
              {l}<span className="block text-xs">{RANGES[i]}</span>
            </li>
          ))}
        </ol>
        <ul className="mt-4 space-y-2">
          {m.factors.map((f) => (
            <li key={f.label} className="grid items-center gap-2 sm:grid-cols-[14rem_1fr]">
              <span>{f.label} <span className="text-xs text-muted">weight {pct(f.weight * 100)}</span></span>
              <Meter label={`${f.label} score`} value={f.value} />
            </li>
          ))}
        </ul>
      </Panel>
      <Readings items={[
        { label: 'Berth utilisation', value: pct(m.berthUtilization) }, { label: 'Waiting vessels', value: m.waiting },
        { label: 'Average waiting time', value: `${m.avgWaitingHours.toFixed(1)} h` }, { label: 'Delayed consignments', value: m.delays.length },
        { label: 'Warehouse utilisation', value: pct(m.warehouseUtilization) },
      ]} />
      <TrendChart title="Congestion index history" data={series.slice(-days)} unit="" series={[{ key: 'congestionIndex', label: 'Index', type: 'area' }]} actions={<Segmented label="History range" value={days} onChange={setDays} options={[[30, '30 d'], [90, '90 d'], [365, '1 y']]} />} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Waiting vessels" flush>
          <DataTable caption="Waiting vessels" rows={waiting} onRowClick={(v) => setVesselId(v.id)} empty="No vessels are waiting" emptyHint="" columns={[
            { key: 'name', label: 'Vessel' }, { key: 'type', label: 'Type' },
            { key: 'arrivedAt', label: 'Arrived', render: (v) => dateTime(v.arrivedAt) },
            { key: 'waited', label: 'Waiting (h)', numeric: true, sort: (v) => waitingHoursOf(v), render: (v) => waitingHoursOf(v).toFixed(1) },
          ]} />
        </Panel>
        <Panel title="Loading and unloading delays" flush>
          <DataTable caption="Delayed cargo" rows={m.delays} empty="No handling delays" emptyHint="" columns={[
            { key: 'ref', label: 'Reference' }, { key: 'status', label: 'Status', render: (c) => <Badge value={c.status} /> },
            { key: 'quantity', label: 'Quantity (t)', numeric: true, render: (c) => num(c.quantity) },
            { key: 'arrivedAt', label: 'Arrived', render: (c) => dateTime(c.arrivedAt) },
          ]} />
        </Panel>
      </div>
      <Panel title="Congestion alerts" flush>
        {!alerts.length ? <EmptyState title="No congestion alerts" /> : <ul>{alerts.map((r) => <li key={r.id} className="border-b border-line px-4 py-2 last:border-0"><Badge value={r.severity} /><div className="font-medium">{r.title}</div><div className="text-muted">{r.detail}</div></li>)}</ul>}
      </Panel>
      {vesselId && <VesselDetails vesselId={vesselId} onClose={() => setVesselId(null)} />}
    </div>
  );
}
