import { useMemo, useState } from 'react';
import TrendChart from '../../components/charts/TrendChart.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import { Badge, Meter, PageHeader, Panel, Readings, Segmented } from '../../components/common/ui.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { supplyDemand } from '../../services/insights.js';
import { num, pct, sum } from '../../utils/format.js';

const columns = (first, demand, capacity) => [
  { key: 'name', label: first },
  { key: 'demand', label: demand, numeric: true, render: (r) => num(r.demand) },
  { key: 'capacity', label: capacity, numeric: true, render: (r) => num(r.capacity) },
  { key: 'gap', label: 'Spare (+) or short (−)', numeric: true, render: (r) => `${r.gap > 0 ? '+' : ''}${num(r.gap)}` },
  { key: 'utilization', label: 'Capacity used', render: (r) => (r.capacity ? <div className="w-40"><Meter label={`${r.name} capacity used`} value={r.utilization} /></div> : 'No capacity') },
  { key: 'verdict', label: 'Assessment', render: (r) => <Badge value={r.verdict} /> },
];

export default function SupplyDemand() {
  const { db, portId } = usePortData();
  const [days, setDays] = useState(7);
  const a = useMemo(() => supplyDemand(db, portId, days), [db, portId, days]);
  const all = [...a.storage, ...a.berths, a.handling];

  return (
    <div className="space-y-4">
      <PageHeader title="Supply-demand analysis" description="Forecast demand set against storage, berths and handling capacity.">
        <Segmented label="Planning horizon" value={days} onChange={setDays} options={[[7, '7 days'], [14, '14 days'], [30, '30 days']]} />
      </PageHeader>
      <Readings items={[
        { label: 'Storage capacity used', value: pct((sum(a.storage, (s) => s.demand) / (sum(a.storage, (s) => s.capacity) || 1)) * 100) },
        { label: 'Daily handling capacity used', value: pct(a.handling.utilization) },
        { label: `Vessels expected in ${days} days`, value: a.expected.length },
        { label: 'Shortages', value: all.filter((r) => r.verdict === 'Shortage').length, highlight: true },
        { label: 'Excess capacity', value: all.filter((r) => r.verdict === 'Excess capacity').length },
      ]} />
      <Panel title="Operational recommendations" flush>
        <ul>{a.recommendations.map((r) => <li key={r.text} className="flex flex-wrap gap-3 border-b border-line px-4 py-2 last:border-0"><span className="w-20"><Badge value={r.level} /></span><span className="flex-1">{r.text}</span></li>)}</ul>
      </Panel>
      <TrendChart title="Predicted storage demand and capacity" data={a.storage} xKey="name" unit="t" series={[{ key: 'demand', label: 'Predicted demand', type: 'bar' }, { key: 'capacity', label: 'Capacity', type: 'bar' }]} />
      <Panel title="Cargo demand and storage capacity" flush><DataTable caption="Storage comparison" rows={a.storage} columns={columns('Category', 'Demand (t)', 'Capacity (t)')} /></Panel>
      <Panel title="Berth requirement and open berths" flush><DataTable caption="Berth comparison" rows={a.berths} columns={columns('Berth type', 'Vessels needing a berth', 'Open berths')} /></Panel>
      <Panel title="Vessel cargo and handling capacity" flush><DataTable caption="Handling comparison" rows={[a.handling]} columns={columns('Measure', 'Forecast per day (t)', 'Capacity per day (t)')} /></Panel>
    </div>
  );
}
