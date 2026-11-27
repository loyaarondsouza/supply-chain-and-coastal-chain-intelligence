import { useState } from 'react';
import { Download } from 'lucide-react';
import TrendChart from '../../components/charts/TrendChart.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import { Button, PageHeader, Panel, Select } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { REPORTS, buildReport } from '../../services/reports.js';
import { downloadCsv } from '../../utils/csv.js';
import { DAY, dayKey, num, shortDate } from '../../utils/format.js';

export default function Reports() {
  const { port, notify } = usePort();
  const { db, portId, series } = usePortData();
  const today = dayKey(Date.now());
  const [type, setType] = useState('throughput');
  const [from, setFrom] = useState(dayKey(Date.now() - 29 * DAY));
  const [to, setTo] = useState(today);
  const def = REPORTS[type];
  const error = !from || !to ? 'Choose both dates.' : from > to ? 'The start date must be on or before the end date.' : '';
  const rows = error ? [] : buildReport(db, portId, type, from, to);
  const preset = (days) => { setFrom(dayKey(Date.now() - (days - 1) * DAY)); setTo(today); };
  const exportCsv = () => { downloadCsv(`${port.code}-${type}-${from}-to-${to}.csv`, def.columns, rows); notify(`Exported ${rows.length} rows`); };
  const columns = def.columns.map((c) => ({
    key: c.key, label: c.label, numeric: c.numeric,
    render: (r) => (c.key === 'date' ? shortDate(`${r.date}T12:00:00`) : r[c.key] === null ? '—' : typeof r[c.key] === 'number' ? (Number.isInteger(r[c.key]) ? num(r[c.key]) : r[c.key]) : r[c.key]),
  }));

  return (
    <div className="space-y-4">
      <PageHeader title="Analytics and reports" description={`History from ${shortDate(`${series[0].date}T12:00:00`)}. Today’s row is partial.`}>
        <Button variant="primary" icon={Download} disabled={!rows.length} onClick={exportCsv}>Export CSV</Button>
      </PageHeader>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">Report<br /><Select label="Report" value={type} onChange={setType} options={Object.entries(REPORTS).map(([k, r]) => [k, r.title])} /></label>
        <label className="block">From<br /><input type="date" className="field" value={from} min={series[0].date} max={today} aria-invalid={Boolean(error)} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="block">To<br /><input type="date" className="field" value={to} min={series[0].date} max={today} aria-invalid={Boolean(error)} onChange={(e) => setTo(e.target.value)} /></label>
        <Button onClick={() => preset(7)}>Last 7 days</Button>
        <Button onClick={() => preset(30)}>Last 30 days</Button>
        <Button onClick={() => preset(365)}>Last 12 months</Button>
      </div>
      {error && <p role="alert" className="text-critical">{error}</p>}
      <TrendChart title={def.title} data={rows} height={300} unit={def.unit} series={def.chart.map(([key, label]) => ({ key, label, type: rows.length > 60 ? 'line' : 'bar' }))} />
      <Panel title={`${def.title}: ${rows.length} days`} flush>
        <DataTable key={`${type}-${from}-${to}`} caption={def.title} rows={rows} columns={columns} pageSize={15} empty="No data in this date range" />
      </Panel>
    </div>
  );
}
