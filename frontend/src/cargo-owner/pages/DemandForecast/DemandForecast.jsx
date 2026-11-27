import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { Badge, Card, PageHeader, Select, StatCard } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import { CATEGORIES } from '../../data/constants';
import { HORIZON, buildForecast, categoryTrends } from '../../utils/forecast';
import { fmtNum } from '../../utils/format';

const COASTER_T = 1500; // assumed average coaster load, for indicative sailings only

export default function DemandForecast() {
  const { colors, chrome } = useChartTheme();
  const [period, setPeriod] = useState('weekly');
  const [cat, setCat] = useState('All categories');
  const rows = useMemo(() => buildForecast(cat, period), [cat, period]);
  const trends = useMemo(() => categoryTrends(period), [period]);
  const unit = period === 'weekly' ? 'week' : 'month';
  const future = rows.filter((r) => r.future);
  const nextTotal = future.reduce((t, r) => t + r.predicted, 0);
  const lastTotal = rows.filter((r) => !r.future).slice(-HORIZON[period]).reduce((t, r) => t + r.actual, 0);
  const pct = ((nextTotal - lastTotal) / lastTotal) * 100;
  const firstFuture = rows.findIndex((r) => r.future);
  const tip = { contentStyle: { background: chrome.tipBg, border: `1px solid ${chrome.tipBorder}`, borderRadius: 8, color: chrome.text } };
  const Arrow = pct > 2 ? ArrowUpRight : pct < -2 ? ArrowDownRight : ArrowRight;

  const cols = [
    { key: 'category', label: 'Category' },
    { key: 'last', label: `Recent avg per ${unit} (t)`, render: (r) => fmtNum(r.last) },
    { key: 'next', label: `Forecast avg per ${unit} (t)`, render: (r) => fmtNum(r.next) },
    { key: 'pct', label: 'Change', render: (r) => `${r.pct > 0 ? '+' : ''}${r.pct.toFixed(1)}%` },
    { key: 'direction', label: 'Trend', render: (r) => <Badge tone={r.direction === 'Increasing' ? 'warning' : r.direction === 'Decreasing' ? 'info' : 'neutral'}>{r.direction}</Badge> },
  ];

  return (
    <>
      <PageHeader title="Demand Forecast" subtitle="Forecasts use a linear trend fitted to 12 periods of simulated history, not a production model." />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="flex gap-2" role="group" aria-label="Forecast period">
          {['weekly', 'monthly'].map((p) => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)} className={`rounded-full border px-4 py-1.5 text-sm capitalize ${period === p ? 'border-primary bg-primary text-primary-fg' : 'border-line text-muted hover:bg-surface2'}`}>{p}</button>)}
        </div>
        <div className="w-60"><Select aria-label="Product category" value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', ...CATEGORIES]} /></div>
      </div>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label={`Forecast, next ${HORIZON[period]} ${unit}s`} value={`${fmtNum(nextTotal)} t`} icon={Arrow} tone={pct > 2 ? 'warning' : 'info'} hint={`${pct > 0 ? '+' : ''}${pct.toFixed(1)}% vs the last ${HORIZON[period]} ${unit}s`} />
        <StatCard label="Estimated sailings needed" value={Math.ceil(nextTotal / COASTER_T)} hint={`At about ${fmtNum(COASTER_T)} t per coaster`} />
        <StatCard label="Peak period" value={future.reduce((a, b) => (b.predicted > a.predicted ? b : a)).label} hint={`${fmtNum(Math.max(...future.map((f) => f.predicted)))} t expected`} />
      </div>
      <Card title={`Actual and predicted demand (tons per ${unit})`}>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={rows}><CartesianGrid stroke={chrome.grid} vertical={false} /><XAxis dataKey="label" stroke={chrome.axis} fontSize={12} /><YAxis stroke={chrome.axis} fontSize={12} width={52} tickFormatter={fmtNum} />
            <Tooltip {...tip} formatter={(v) => `${fmtNum(v)} t`} /><Legend wrapperStyle={{ fontSize: 12, color: chrome.axis }} />
            <Line dataKey="actual" name="Actual" stroke={colors[0]} strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
            <Line dataKey="predicted" name="Predicted" stroke={colors[1]} strokeWidth={2.5} strokeDasharray="6 5" dot={(p) => (p.index >= firstFuture ? <circle key={p.index} cx={p.cx} cy={p.cy} r={4} fill={colors[1]} /> : <g key={p.index} />)} /></LineChart>
        </ResponsiveContainer>
      </Card>
      <h2 className="mb-3 mt-6 text-base font-semibold">Demand by product category</h2>
      <DataTable columns={cols} rows={trends.map((t) => ({ ...t, id: t.category }))} pageSize={10} />
    </>
  );
}
