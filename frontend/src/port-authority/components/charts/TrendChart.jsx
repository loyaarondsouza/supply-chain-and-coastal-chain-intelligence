import { useState } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Panel, Button, EmptyState } from '../common/ui.jsx';
import { compact, num, shortDate } from '../../utils/format.js';

const label = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? shortDate(`${v}T12:00:00`) : v);

/**
 * One y-axis per chart. series: { key, label, type: 'bar'|'line'|'area', color?, dashed? }
 * Every chart has a table view of the same numbers.
 */
export default function TrendChart({ title, data, series, xKey = 'date', unit = '', height = 240, actions }) {
  const [table, setTable] = useState(false);
  const color = (s, i) => s.color || (i === 0 ? 'var(--series-1)' : 'var(--series-2)');
  const tick = { fill: 'var(--muted)', fontSize: 12 };
  return (
    <Panel title={title} actions={<div className="flex items-center gap-2">{actions}<Button variant="ghost" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</Button></div>}>
      {!data.length ? <EmptyState title="No data for this period" /> : table ? (
        <div className="overflow-auto" style={{ height }} tabIndex={0}>
          <table className="w-full text-left">
            <thead><tr className="border-b border-line"><th scope="col">{xKey === 'date' ? 'Date' : 'Item'}</th>{series.map((s) => <th key={s.key} scope="col" className="text-right">{s.label}</th>)}</tr></thead>
            <tbody>{data.map((d) => <tr key={d[xKey]} className="border-b border-line"><th scope="row" className="font-normal">{label(d[xKey])}</th>{series.map((s) => <td key={s.key} className="text-right">{d[s.key] === null || d[s.key] === undefined ? '—' : num(d[s.key])}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div role="img" aria-label={`${title}. Use Show table for the values.`} style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barGap={2}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey={xKey} tick={tick} tickFormatter={label} stroke="var(--border)" minTickGap={16} />
              <YAxis tick={tick} tickFormatter={compact} stroke="var(--border)" width={44} />
              <Tooltip labelFormatter={label} formatter={(v, name) => [`${num(v)} ${unit}`, name]} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text)' }} itemStyle={{ color: 'var(--text)' }} cursor={{ fill: 'var(--surface-2)' }} />
              {series.length > 1 && <Legend formatter={(v) => <span style={{ color: 'var(--text)' }}>{v}</span>} />}
              {series.map((s, i) => {
                const common = { dataKey: s.key, name: s.label, isAnimationActive: false };
                if (s.type === 'bar') return <Bar key={s.key} {...common} fill={color(s, i)} radius={[3, 3, 0, 0]} maxBarSize={28} />;
                if (s.type === 'area') return <Area key={s.key} {...common} stroke={color(s, i)} fill={color(s, i)} fillOpacity={0.18} strokeWidth={2} />;
                return <Line key={s.key} {...common} stroke={color(s, i)} strokeWidth={2} strokeDasharray={s.dashed ? '6 4' : undefined} dot={false} />;
              })}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}
