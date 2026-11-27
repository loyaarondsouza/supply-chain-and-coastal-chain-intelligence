import FormModal from './FormModal.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { portById } from '../../data/ports.js';
import { COMPANIES, VESSEL_TYPES } from '../../data/reference.js';
import { connectedPorts } from '../../services/operations.js';

export default function VesselForm({ onClose }) {
  const { run, portId } = usePort();
  return (
    <FormModal
      title="Add vessel"
      submitLabel="Add vessel"
      onClose={onClose}
      note="The vessel is registered as incoming to this port."
      fields={[
        { name: 'name', label: 'Vessel name' },
        { name: 'imo', label: 'IMO number', hint: '7 digits, for example 9074729' },
        { name: 'company', label: 'Shipping company', type: 'select', options: COMPANIES },
        { name: 'type', label: 'Vessel type', type: 'select', options: VESSEL_TYPES },
        { name: 'origin', label: 'Sailing from', type: 'select', options: connectedPorts(portId).map((id) => [id, portById(id).name]) },
        { name: 'eta', label: 'ETA', type: 'datetime-local' },
        { name: 'length', label: 'Length overall (m)', type: 'number' },
        { name: 'draft', label: 'Draft (m)', type: 'number' },
        { name: 'dwt', label: 'Deadweight (t)', type: 'number' },
        { name: 'speed', label: 'Speed (kn)', type: 'number' },
      ]}
      onSubmit={(v) => run('createVessel', { ...v, portId }, 'Vessel added')}
    />
  );
}
