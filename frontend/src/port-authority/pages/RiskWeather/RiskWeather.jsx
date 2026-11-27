import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import DataTable from '../../components/tables/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';
import { Badge, Button, Details, EmptyState, PageHeader, Panel, Readings, Select } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { useDetail } from '../../hooks/useDetail.js';
import { SEVERITIES, weatherSeverity } from '../../services/insights.js';
import { dateTime, shortDate } from '../../utils/format.js';

export default function RiskWeather() {
  const { run, port } = usePort();
  const { risks, weather: w, activeVessels } = usePortData();
  const [selected, select] = useDetail();
  const [severity, setSeverity] = useState('all');
  const [category, setCategory] = useState('all');
  const rows = risks.filter((r) => (severity === 'all' || r.severity === severity) && (category === 'all' || r.category === category));
  const risk = risks.find((r) => r.id === selected);
  const sea = weatherSeverity(w);
  const affected = activeVessels.filter((v) => v.status === 'incoming' || v.status === 'waiting');
  const warnings = [...w.warnings, ...(sea ? [`${sea} sea state risk for arrivals at ${port.name}`] : [])];

  return (
    <div className="space-y-4">
      <PageHeader title="Risk and weather" description={`Sample observation for ${port.name}, ${dateTime(w.observedAt)}.`} />
      <Readings items={[
        { label: 'Conditions', value: w.condition, note: `${w.tempC} °C, visibility ${w.visibilityKm} km` },
        { label: 'Wind', value: `${w.windKn} kn`, note: `${w.windDir}, gusts ${w.gustKn} kn` },
        { label: 'Rainfall', value: `${w.rainMm} mm`, note: 'Last 24 hours' },
        { label: 'Wave height', value: `${w.waveM} m` },
        { label: 'Weather warnings', value: warnings.length, highlight: warnings.length > 0 },
      ]} />
      {warnings.length > 0 && (
        <Panel title="Weather alerts affecting arrivals">
          <ul className="space-y-1">{warnings.map((t) => <li key={t} className="flex gap-2"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-serious" aria-hidden />{t}</li>)}</ul>
          <p className="mt-2 text-muted">Inbound and anchored vessels: {affected.map((v) => v.name).join(', ') || 'none'}.</p>
        </Panel>
      )}
      <Panel title="Five-day outlook" flush>
        <DataTable caption="Weather forecast" rows={w.forecast} columns={[
          { key: 'date', label: 'Date', render: (d) => shortDate(`${d.date}T12:00:00`) },
          { key: 'windKn', label: 'Wind (kn)', numeric: true }, { key: 'rainMm', label: 'Rain (mm)', numeric: true }, { key: 'waveM', label: 'Waves (m)', numeric: true },
          { key: 'risk', label: 'Risk', render: (d) => (weatherSeverity(d) ? <Badge value={weatherSeverity(d)} /> : <Badge value="No warning" tone="good" />) },
        ]} />
      </Panel>
      <Panel title="Operational risks" actions={<div className="flex gap-2">
        <Select label="Severity" value={severity} onChange={setSeverity} options={[['all', 'All severities'], ...SEVERITIES]} />
        <Select label="Risk type" value={category} onChange={setCategory} options={[['all', 'All types'], ...new Set(risks.map((r) => r.category))]} />
      </div>} flush>
        {!risks.length ? <EmptyState title="No risks detected" hint="Rules run continuously on current data." /> : (
          <DataTable caption="Operational risks" rows={rows} onRowClick={(r) => select(r.id)} columns={[
            { key: 'title', label: 'Risk' }, { key: 'category', label: 'Type' },
            { key: 'severity', label: 'Severity', sort: (r) => SEVERITIES.indexOf(r.severity), render: (r) => <Badge value={r.severity} /> },
            { key: 'affected', label: 'Affected', sort: (r) => r.affected.length, render: (r) => (r.affected.length > 2 ? `${r.affected.slice(0, 2).join(', ')} +${r.affected.length - 2}` : r.affected.join(', ') || '—') },
            { key: 'acknowledged', label: 'State', render: (r) => (r.acknowledged ? 'Acknowledged' : 'Open') },
          ]} />
        )}
      </Panel>
      {risk && (
        <Modal title={risk.title} onClose={() => select(null)}>
          <Details items={[['Severity', <Badge key="s" value={risk.severity} />], ['Type', risk.category]]} />
          <p className="mt-3">{risk.detail}</p>
          <h3 className="mt-4 font-semibold">Affected vessels or operations</h3>
          <p>{risk.affected.join(', ') || 'None identified'}</p>
          <h3 className="mt-4 font-semibold">Recommended corrective actions</h3>
          <ul className="list-disc pl-5">{risk.actions.map((a) => <li key={a}>{a}</li>)}</ul>
          <div className="mt-4 flex justify-end">
            <Button variant="primary" disabled={risk.acknowledged} onClick={() => run('acknowledgeRisk', { id: risk.id }, 'Risk acknowledged')}>{risk.acknowledged ? 'Acknowledged' : 'Acknowledge risk'}</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
