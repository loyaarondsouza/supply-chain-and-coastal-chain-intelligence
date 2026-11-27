import { useMemo, useState } from 'react';
import TrendChart from '../../components/charts/TrendChart.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import { EmptyState, PageHeader, Panel, Readings, Segmented, Select } from '../../components/common/ui.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { CARGO_CATEGORIES } from '../../data/reference.js';
import { DWELL_DAYS, forecast, storageRequirement, volumeOf } from '../../services/forecast.js';
import { num, pct, shortDate, sum } from '../../utils/format.js';

export default function DemandForecast() {
  const { history, warehouses } = usePortData();
  const [granularity, setGranularity] = useState('daily');
  const [category, setCategory] = useState('All');
  const f = useMemo(() => forecast(history, category, granularity), [history, category, granularity]);
  if (!f) return <EmptyState title="Not enough history to forecast" hint="At least 30 days of handling records are needed." />;

  const unit = { daily: 'day', weekly: 'week', monthly: '30 days' }[granularity];
  const chart = [...f.actual.map((a) => ({ date: a.date, actual: a.actual, predicted: a.predicted })), ...f.upcoming.map((u) => ({ date: u.date, predicted: u.predicted }))];
  const past = history.slice(-90).map((h) => ({ date: h.date, volume: volumeOf(h, category) }));
  const storage = CARGO_CATEGORIES.filter((c) => category === 'All' || c === category).map((c) => {
    const need = storageRequirement(history, c, 14);
    const capacity = sum(warehouses.filter((w) => w.categories.includes(c)), (w) => w.capacity);
    return { id: c, category: c, dwell: DWELL_DAYS[c], need, capacity, use: capacity ? (need / capacity) * 100 : 0 };
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Demand forecast" description="A trend and day-of-week model fitted to this port’s handling history.">
        <Segmented label="Forecast period" value={granularity} onChange={setGranularity} options={[['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']]} />
        <Select label="Cargo category" value={category} onChange={setCategory} options={[['All', 'All categories'], ...CARGO_CATEGORIES]} />
      </PageHeader>
      <Readings items={[
        { label: `Forecast total, ${f.upcoming.length} periods`, value: `${num(f.total)} t` },
        { label: `Average per ${unit}`, value: `${num(f.mean)} t` },
        { label: 'Highest period', value: f.peaks[0] ? shortDate(`${f.peaks[0].date}T12:00:00`) : '—', note: f.peaks[0] ? `${num(f.peaks[0].predicted)} t` : 'No period above average', highlight: true },
        { label: 'Back-test error (MAPE)', value: `${f.mape.toFixed(1)}%`, note: 'Lower is better' },
      ]} />
      <TrendChart title="Actual and predicted demand" data={chart} height={320} unit="t" series={[{ key: 'actual', label: 'Actual', type: 'line' }, { key: 'predicted', label: 'Predicted', type: 'line', dashed: true }]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <TrendChart title="Historical handling, 90 days" data={past} unit="t" series={[{ key: 'volume', label: 'Handled', type: 'area' }]} />
        <Panel title="Peak periods" flush>
          {!f.peaks.length ? <EmptyState title="No peaks above average" /> : (
            <ul>{f.peaks.map((p) => <li key={p.date} className="flex justify-between border-b border-line px-4 py-2 last:border-0"><span>{unit === 'day' ? '' : `${unit} from `}{shortDate(`${p.date}T12:00:00`)}</span><span className="tabular-nums">{num(p.predicted)} t ({pct((p.predicted / f.mean - 1) * 100)} above average)</span></li>)}</ul>
          )}
        </Panel>
      </div>
      <Panel title="Estimated storage requirement, next 14 days" flush>
        <DataTable caption="Storage requirement by category" rows={storage} columns={[
          { key: 'category', label: 'Category' },
          { key: 'dwell', label: 'Average dwell (days)', numeric: true },
          { key: 'need', label: 'Space needed (t)', numeric: true, render: (r) => num(r.need) },
          { key: 'capacity', label: 'Capacity (t)', numeric: true, render: (r) => num(r.capacity) },
          { key: 'use', label: 'Share of capacity', numeric: true, render: (r) => pct(r.use) },
        ]} />
      </Panel>
    </div>
  );
}
