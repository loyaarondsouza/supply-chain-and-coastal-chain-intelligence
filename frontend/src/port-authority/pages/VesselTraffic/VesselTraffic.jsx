import { useState } from 'react';
import { Pause, Play, Plus } from 'lucide-react';
import PortMap, { VesselGlyph } from '../../components/maps/PortMap.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import VesselDetails from '../../components/common/VesselDetails.jsx';
import VesselForm from '../../components/forms/VesselForm.jsx';
import { Badge, Button, PageHeader, Panel, SearchBox, Segmented, Select } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { useDetail } from '../../hooks/useDetail.js';
import { portById } from '../../data/ports.js';
import { VESSEL_TYPES } from '../../data/reference.js';
import { dateTime } from '../../utils/format.js';

export default function VesselTraffic() {
  const { port, settings, setSettings } = usePort();
  const { vessels, activeVessels } = usePortData();
  const [selected, select] = useDetail();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const q = query.trim().toLowerCase();
  const rows = vessels.filter((v) =>
    (status === 'all' || v.status === status || (status === 'incoming' && v.status === 'waiting')) &&
    (type === 'all' || v.type === type) &&
    `${v.name} ${v.imo} ${v.company}`.toLowerCase().includes(q));
  const chosen = activeVessels.find((v) => v.id === selected);

  const lines = chosen ? [
    { id: 'planned', path: chosen.path, dashed: true, label: `Planned route: ${portById(chosen.origin).name} to ${portById(chosen.destination).name}` },
    { id: 'track', path: chosen.history.map((h) => [h.lat, h.lng]), color: 'var(--series-2)', weight: 3, label: 'Movement history' },
  ] : [];
  const destination = chosen && portById(chosen.destination);

  return (
    <div className="space-y-4">
      <PageHeader title="Vessel traffic" description="Select a vessel to see its route, track and details.">
        <Button icon={settings.simulate ? Pause : Play} onClick={() => setSettings({ ...settings, simulate: !settings.simulate })}>{settings.simulate ? 'Pause simulation' : 'Start simulation'}</Button>
        <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add vessel</Button>
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        <SearchBox label="Search name, IMO, company" value={query} onChange={setQuery} />
        <Segmented label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['incoming', 'Incoming'], ['docked', 'Docked'], ['departing', 'Departing'], ['departed', 'Departed']]} />
        <Select label="Vessel type" value={type} onChange={setType} options={[['all', 'All types'], ...VESSEL_TYPES]} />
      </div>
      <Panel flush>
        <PortMap label="Map of vessel positions" center={[port.lat, port.lng]} zoom={6} vessels={rows.filter((v) => v.status !== 'departed')} selectedId={selected} onSelect={select} lines={lines}
          ports={[{ ...port }, ...(destination && destination.id !== port.id ? [{ ...destination, label: `Destination: ${destination.name}` }] : [])]}
          focus={chosen ? { key: chosen.id, position: chosen.position } : null} />
        <ul className="flex flex-wrap gap-4 border-t border-line px-4 py-2" aria-label="Map legend">
          {[['incoming', 'Incoming'], ['waiting', 'Waiting at anchorage'], ['docked', 'Docked'], ['departing', 'Departing']].map(([s, text]) => <li key={s} className="flex items-center gap-1.5"><VesselGlyph status={s} />{text}</li>)}
        </ul>
      </Panel>
      <Panel title={`Vessels (${rows.length})`} flush>
        <DataTable caption="Vessels" rows={rows} onRowClick={(v) => select(v.id)} columns={[
          { key: 'name', label: 'Vessel' },
          { key: 'imo', label: 'IMO' },
          { key: 'company', label: 'Shipping company' },
          { key: 'type', label: 'Type' },
          { key: 'status', label: 'Status', render: (v) => <Badge value={v.status} /> },
          { key: 'speed', label: 'Speed (kn)', numeric: true },
          { key: 'destination', label: 'Destination', render: (v) => portById(v.destination).name },
          { key: 'eta', label: 'ETA', sort: (v) => v.eta, render: (v) => dateTime(v.eta) },
        ]} />
      </Panel>
      {selected && <VesselDetails vesselId={selected} onClose={() => select(null)} />}
      {adding && <VesselForm onClose={() => setAdding(false)} />}
    </div>
  );
}
