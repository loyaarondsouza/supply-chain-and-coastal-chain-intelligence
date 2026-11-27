import { useState } from 'react';
import Modal, { ConfirmDialog } from './Modal.jsx';
import { Badge, Button, Details, Timeline } from './ui.jsx';
import AssignmentForm from '../forms/AssignmentForm.jsx';
import FormModal from '../forms/FormModal.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { portById } from '../../data/ports.js';
import { connectedPorts } from '../../services/operations.js';
import { isLive } from '../../services/selectors.js';
import { dateTime, num } from '../../utils/format.js';

export default function VesselDetails({ vesselId, onClose }) {
  const { run } = usePort();
  const [error, setError] = useState('');
  const { db, assignments, cargo } = usePortData();
  const [dialog, setDialog] = useState(null);
  const v = db.vessels.find((x) => x.id === vesselId);
  if (!v) return null;
  const assignment = assignments.find((a) => a.vesselId === v.id && isLive(a));
  const berth = assignment && db.berths.find((b) => b.id === assignment.berthId);
  const aboard = cargo.filter((c) => c.vesselId === v.id);
  const act = (name, success) => { setError(''); run(name, { id: v.id }, success).catch((e) => setError(e.message)); };

  return (
    <Modal side title={v.name} onClose={onClose}>
      <div className="mb-3"><Badge value={v.status} /></div>
      <Details items={[
        ['IMO number', v.imo], ['Shipping company', v.company], ['Vessel type', v.type], ['Speed', `${v.speed} kn`],
        ['Origin', portById(v.origin).name], ['Destination', portById(v.destination).name], ['ETA', dateTime(v.eta)], ['Planned ETA', dateTime(v.scheduledEta)],
        ['Length', `${v.length} m`], ['Draft', `${v.draft} m`], ['Deadweight', `${num(v.dwt)} t`], ['Berth', berth ? `${berth.number} (${assignment.status})` : 'Not assigned'],
        ['Position', `${v.position[0].toFixed(3)}° N, ${v.position[1].toFixed(3)}° E`], ['Cargo', aboard.map((c) => c.ref).join(', ') || 'None recorded'],
      ]} />
      <div className="mt-4 flex flex-wrap gap-2">
        {v.status === 'incoming' && <Button onClick={() => act('markArrived', 'Arrival recorded')}>Record arrival</Button>}
        {v.status === 'waiting' && assignment && <Button variant="primary" onClick={() => act('dockVessel', 'Vessel berthed')}>Berth vessel</Button>}
        {['incoming', 'waiting'].includes(v.status) && <Button variant={assignment ? 'secondary' : 'primary'} onClick={() => setDialog('assign')}>{assignment ? 'Change berth' : 'Assign berth'}</Button>}
        {['docked', 'waiting'].includes(v.status) && <Button onClick={() => setDialog('depart')}>Record departure</Button>}
        <Button variant="danger" onClick={() => setDialog('delete')}>Remove vessel</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-critical">{error}</p>}
      <h3 className="mt-6 mb-2 text-base font-semibold">Movement history</h3>
      <Timeline events={[...v.history].reverse().map((h) => ({ time: h.time, title: h.event, meta: `${dateTime(h.time)}, ${h.speed} kn at ${h.lat.toFixed(2)}, ${h.lng.toFixed(2)}` }))} />
      {dialog === 'assign' && <AssignmentForm assignment={assignment} vesselId={v.id} onClose={() => setDialog(null)} />}
      {dialog === 'depart' && (
        <FormModal title={`Record departure of ${v.name}`} submitLabel="Record departure" initial={{ destination: connectedPorts(v.portId).includes(v.origin) ? v.origin : '' }} onClose={() => setDialog(null)}
          fields={[{ name: 'destination', label: 'Next port', type: 'select', full: true, options: connectedPorts(v.portId).map((id) => [id, portById(id).name]) }]}
          onSubmit={(values) => run('departVessel', { id: v.id, destination: values.destination }, 'Departure recorded')} />
      )}
      {dialog === 'delete' && <ConfirmDialog title="Remove vessel" message={`Remove ${v.name} from the register? This cannot be undone.`} confirmLabel="Remove vessel" onClose={() => setDialog(null)} onConfirm={async () => { await run('deleteVessel', { id: v.id }, 'Vessel removed'); onClose(); }} />}
    </Modal>
  );
}
