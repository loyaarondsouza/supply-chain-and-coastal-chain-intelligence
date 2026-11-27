import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, Card, Field, PageHeader } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import { companyById } from '../../data/companies';
import { portName } from '../../data/ports';
import { buildInventory } from '../../utils/inventory';
import { buildForecast } from '../../utils/forecast';
import { CATEGORIES } from '../../data/constants';
import { downloadCsv } from '../../utils/csv';
import { fmtDate, fmtDateTime, fmtINR, fmtNum, toInputDate } from '../../utils/format';

const TABS = [['movement', 'Cargo movement'], ['history', 'Shipment history'], ['expenses', 'Transportation expenses'], ['status', 'Pending and completed'], ['inventory', 'Inventory'], ['forecast', 'Demand forecast']];
const col = (key, label, value, show) => ({ key, label, value, show: show ?? value });

export default function Reports() {
  const state = useApp();
  const { cargo, requests, shipments } = state;
  const [tab, setTab] = useState('movement');
  const [from, setFrom] = useState(toInputDate(new Date(Date.now() - 120 * 86400e3).toISOString()));
  const [to, setTo] = useState(toInputDate(new Date(Date.now() + 120 * 86400e3).toISOString()));
  const cargoName = (id) => cargo.find((c) => c.id === id)?.name ?? id;

  const report = useMemo(() => {
    const lane = (s) => `${portName(s.source)} to ${portName(s.destination)}`;
    switch (tab) {
      case 'movement': return { dateOf: (r) => r.departure, rows: shipments, columns: [col('id', 'Shipment', (r) => r.id), col('cargo', 'Cargo', (r) => cargoName(r.cargoId)), col('lane', 'Route', lane), col('qty', 'Quantity', (r) => `${r.quantity} ${r.unit}`, (r) => `${fmtNum(r.quantity)} ${r.unit}`), col('dep', 'Departure', (r) => toInputDate(r.departure), (r) => fmtDate(r.departure)), col('status', 'Status', (r) => r.status)] };
      case 'history': return { dateOf: (r) => r.at, rows: shipments.flatMap((s) => s.history.map((h) => ({ sid: s.id, vessel: s.vessel, ...h }))), columns: [col('sid', 'Shipment', (r) => r.sid), col('vessel', 'Vessel', (r) => r.vessel), col('event', 'Event', (r) => r.event), col('at', 'Time', (r) => r.at, (r) => fmtDateTime(r.at))] };
      case 'expenses': return { dateOf: (r) => r.departure, rows: shipments, columns: [col('id', 'Shipment', (r) => r.id), col('co', 'Shipping company', (r) => companyById(r.companyId)?.name), col('lane', 'Route', lane), col('nm', 'Distance (nm)', (r) => r.distanceNm), col('cost', 'Cost (INR, simulated)', (r) => r.cost, (r) => fmtINR(r.cost)), col('dep', 'Departure', (r) => toInputDate(r.departure), (r) => fmtDate(r.departure))] };
      case 'status': return { dateOf: (r) => r.createdAt, rows: requests, columns: [col('id', 'Request', (r) => r.id), col('cargo', 'Cargo', (r) => cargoName(r.cargoId)), col('group', 'Group', (r) => (['Draft', 'Submitted', 'Under review'].includes(r.status) ? 'Pending' : r.status === 'Completed' ? 'Completed' : r.status === 'Accepted' ? 'In progress' : 'Closed')), col('status', 'Status', (r) => r.status), col('created', 'Created', (r) => toInputDate(r.createdAt), (r) => fmtDate(r.createdAt))] };
      case 'inventory': return { dateOf: (r) => r.storedSince, rows: buildInventory({ cargo, requests }), columns: [col('name', 'Cargo', (r) => r.name), col('port', 'Port', (r) => portName(r.port)), col('loc', 'Location', (r) => r.location), col('qty', 'Quantity', (r) => `${r.quantity} ${r.unit}`, (r) => `${fmtNum(r.quantity)} ${r.unit}`), col('avail', 'Available', (r) => r.available), col('res', 'Reserved', (r) => r.reserved), col('days', 'Days stored', (r) => r.daysStored), col('alerts', 'Alerts', (r) => r.alerts.join('; ') || 'None')] };
      default: return { dateOf: (r) => r.date, rows: CATEGORIES.flatMap((c) => buildForecast(c, 'monthly').map((r) => ({ ...r, category: c }))), columns: [col('cat', 'Category', (r) => r.category), col('period', 'Period', (r) => r.label), col('actual', 'Actual (t)', (r) => r.actual ?? '', (r) => (r.actual == null ? '—' : fmtNum(r.actual))), col('pred', 'Predicted (t)', (r) => r.predicted, (r) => fmtNum(r.predicted)), col('type', 'Type', (r) => (r.future ? 'Forecast' : 'Historical'))] };
    }
  }, [tab, shipments, requests, cargo]);

  const rows = useMemo(() => {
    const a = new Date(from).getTime(), b = new Date(to).getTime() + 86400e3;
    return report.rows.filter((r) => { const t = new Date(report.dateOf(r)).getTime(); return (!from || t >= a) && (!to || t < b); }).map((r, i) => ({ ...r, id: r.id ?? `${tab}-${i}` }));
  }, [report, from, to, tab]);
  const total = tab === 'expenses' ? rows.reduce((t, r) => t + r.cost, 0) : null;
  const dateError = from && to && from > to ? 'Start date must be before the end date.' : '';

  return (
    <>
      <PageHeader title="Analytics & Reports" subtitle="Pick a report and date range, then export it as CSV."
        actions={<Button icon={Download} disabled={!rows.length || !!dateError} onClick={() => downloadCsv(`${tab}-report.csv`, rows, report.columns)}>Export CSV</Button>} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === k ? 'border-primary bg-primary text-primary-fg' : 'border-line text-muted hover:bg-surface2'}`}>{l}</button>)}
      </div>
      <Card className="mb-4"><div className="flex flex-wrap items-start gap-4">
        <Field label="From"><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To" error={dateError}><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <div className="ml-auto text-sm text-muted"><p>{rows.length} rows</p>{total != null && <p className="font-semibold text-ink">Total {fmtINR(total)} (simulated)</p>}</div>
      </div></Card>
      <DataTable key={tab} columns={report.columns.map((c) => ({ key: c.key, label: c.label, sortValue: c.value, render: c.show }))} rows={dateError ? [] : rows} emptyTitle="No data in this range" emptyText="Widen the date range to see results." />
    </>
  );
}
