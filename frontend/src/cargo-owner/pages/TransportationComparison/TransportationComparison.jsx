import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudSun, Route, Send, Star } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import { useChartTheme } from '../../hooks/useChartTheme';
import { Badge, Button, Card, EmptyState, Field, PageHeader, Select } from '../../components/common/ui';
import RequestForm from '../../components/forms/RequestForm';
import { UNITS } from '../../data/constants';
import { ports, portById } from '../../data/ports';
import { quotesFor } from '../../utils/pricing';
import { fmtDate, fmtINR, fmtNum, toInputDate } from '../../utils/format';

const RISK = { Low: 0, Moderate: 1, High: 2 };
const portOpts = ports.map((p) => ({ value: p.id, label: `${p.name} (${p.city})` }));

export default function TransportationComparison() {
  const { cargo, createRequest } = useApp();
  const nav = useNavigate();
  const { colors, chrome } = useChartTheme();
  const [f, setF] = useState({ cargoId: '', source: 'NMP', destination: 'JNP', quantity: 500, unit: 'tons', date: toInputDate(new Date(Date.now() + 3 * 86400e3).toISOString()) });
  const [sortBy, setSortBy] = useState('cost');
  const [chosen, setChosen] = useState('');
  const [requesting, setRequesting] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const pick = (e) => {
    const c = cargo.find((x) => x.id === e.target.value);
    setF((s) => ({ ...s, cargoId: e.target.value, ...(c ? { source: c.origin, destination: c.destination, quantity: c.quantity, unit: c.unit } : {}) }));
  };
  const options = useMemo(() => {
    const o = quotesFor(f.source, f.destination, Number(f.quantity), f.unit, new Date(f.date || Date.now()).toISOString());
    const key = { cost: (a, b) => a.cost - b.cost, duration: (a, b) => a.hours - b.hours, risk: (a, b) => RISK[a.company.risk] - RISK[b.company.risk] || a.cost - b.cost }[sortBy];
    return [...o].sort(key);
  }, [f, sortBy]);
  const valid = f.source && f.destination && f.source !== f.destination && Number(f.quantity) > 0;
  const cheapest = options.length ? Math.min(...options.map((o) => o.cost)) : 0;
  const fastest = options.length ? Math.min(...options.map((o) => o.hours)) : 0;
  const sel = options.find((o) => o.company.id === chosen);
  const crossCoast = valid && portById(f.source).coast !== portById(f.destination).coast;
  const tip = { contentStyle: { background: chrome.tipBg, border: `1px solid ${chrome.tipBorder}`, borderRadius: 8, color: chrome.text } };

  return (
    <>
      <PageHeader title="Transportation Comparison" subtitle="Compare shipping companies for a lane before you send a request." />
      <p role="note" className="mb-5 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2.5 text-sm">Simulated data: prices, schedules, weather and risk below are illustrative, not live quotes or confirmed availability.</p>

      <Card title="Lane details" className="mb-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-3"><Field label="Start from a registered cargo (optional)"><Select value={f.cargoId} onChange={pick} placeholder="Enter details manually" options={cargo.filter((c) => c.status !== 'Delivered').map((c) => ({ value: c.id, label: `${c.id} · ${c.name}` }))} /></Field></div>
          <Field label="Source port"><Select value={f.source} onChange={set('source')} options={portOpts} /></Field>
          <Field label="Destination port" error={f.source === f.destination ? 'Destination must differ from the source.' : ''}><Select value={f.destination} onChange={set('destination')} options={portOpts} error={f.source === f.destination} /></Field>
          <Field label="Earliest date"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="Quantity" error={Number(f.quantity) > 0 ? '' : 'Enter a quantity greater than 0.'}><input type="number" min="0" className="input" value={f.quantity} onChange={set('quantity')} /></Field>
          <Field label="Unit"><Select value={f.unit} onChange={set('unit')} options={UNITS} /></Field>
        </div>
      </Card>

      {!valid ? <Card pad={false}><EmptyState title="Complete the lane details" text="Choose two different ports and a quantity to compare companies." /></Card> : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-muted"><Route size={16} />{options[0].distanceNm} nm · {crossCoast ? 'cross-coast route via the southern tip of India' : 'direct coastal route, offshore waypoints'}</p>
            <div className="w-44"><Select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)} options={[{ value: 'cost', label: 'Lowest cost' }, { value: 'duration', label: 'Shortest duration' }, { value: 'risk', label: 'Lowest risk' }]} /></div>
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="bg-surface2/60"><tr>{['', 'Company and vessel', 'Estimated cost', 'Duration', 'Departure', 'Arrival', 'Weather and risk', 'Rating'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {options.map((o) => (
                  <tr key={o.company.id} className={chosen === o.company.id ? 'bg-primary/10' : ''}>
                    <td className="td"><input type="radio" name="company" aria-label={`Select ${o.company.name}`} checked={chosen === o.company.id} onChange={() => setChosen(o.company.id)} /></td>
                    <td className="td"><p className="font-medium">{o.company.name}</p><p className="text-xs text-muted">{o.company.vessel}</p></td>
                    <td className="td"><p className="font-semibold">{fmtINR(o.cost)}</p>{o.cost === cheapest && <Badge tone="success">Lowest cost</Badge>}</td>
                    <td className="td"><p>{(o.hours / 24).toFixed(1)} days</p>{o.hours === fastest && <Badge tone="info">Fastest</Badge>}</td>
                    <td className="td">{fmtDate(o.departure)}</td><td className="td">{fmtDate(o.arrival)}</td>
                    <td className="td"><Badge>{o.company.risk}</Badge><p className="mt-1 flex items-center gap-1 text-xs text-muted"><CloudSun size={12} />{o.company.weather}</p></td>
                    <td className="td"><span className="inline-flex items-center gap-1"><Star size={14} className="text-accent" />{o.company.rating}</span></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card title="Estimated cost by company">
              <ResponsiveContainer width="100%" height={220}><BarChart data={options.map((o) => ({ name: o.company.name.split(' ')[0], cost: o.cost }))}><CartesianGrid stroke={chrome.grid} vertical={false} /><XAxis dataKey="name" stroke={chrome.axis} fontSize={12} /><YAxis stroke={chrome.axis} fontSize={12} width={60} tickFormatter={(v) => `${Math.round(v / 1000)}k`} /><Tooltip {...tip} formatter={(v) => fmtINR(v)} /><Bar dataKey="cost" name="Cost" fill={colors[0]} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
            </Card>
            <Card title="Your selection">
              {sel ? (
                <div className="space-y-3 text-sm"><p><strong>{sel.company.name}</strong> on {sel.company.vessel}</p><p className="text-muted">About {fmtINR(sel.cost)}, arriving around {fmtDate(sel.arrival)}.</p><Button icon={Send} onClick={() => setRequesting(true)}>Request {sel.company.name}</Button></div>
              ) : <p className="text-sm text-muted">Select a company in the table to send it a transportation request.</p>}
            </Card>
          </div>
        </>
      )}
      {requesting && sel && <RequestForm preset={{ cargoId: f.cargoId, source: f.source, destination: f.destination, quantity: f.quantity, date: f.date, companyId: sel.company.id }} onClose={() => setRequesting(false)} onSave={(d, send) => { createRequest(d, send); nav('/requests'); }} />}
    </>
  );
}
