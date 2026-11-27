import FormModal from './FormModal.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { compatibilityIssues } from '../../services/operations.js';
import { isLive } from '../../services/selectors.js';
import { HOUR, toLocalInput } from '../../utils/format.js';

/** Assign a berth, or change an assignment when `assignment` is given. */
export default function AssignmentForm({ assignment, vesselId = '', berthId = '', onClose }) {
  const { run } = usePort();
  const { db, vessels, berths, assignments } = usePortData();
  const assigned = new Set(assignments.filter(isLive).map((a) => a.vesselId));
  const candidates = assignment ? vessels.filter((v) => v.id === assignment.vesselId) : vessels.filter((v) => ['incoming', 'waiting'].includes(v.status) && !assigned.has(v.id));
  const window = (id) => {
    const v = db.vessels.find((x) => x.id === id);
    const from = Math.max(v ? Date.parse(v.eta) : 0, Date.now() + HOUR);
    return { start: toLocalInput(from), end: toLocalInput(from + 24 * HOUR) };
  };
  const initial = assignment
    ? { vesselId: assignment.vesselId, berthId: assignment.berthId, start: toLocalInput(assignment.start), end: toLocalInput(assignment.end) }
    : { vesselId, berthId, ...window(vesselId) };
  const active = assignment?.status === 'active';

  return (
    <FormModal
      title={assignment ? 'Change berth assignment' : 'Assign berth'}
      submitLabel={assignment ? 'Save assignment' : 'Assign berth'}
      initial={initial}
      onClose={onClose}
      note={(values) => {
        if (!candidates.length) return 'No incoming or waiting vessel is without a berth.';
        const v = db.vessels.find((x) => x.id === values.vesselId);
        if (!v) return 'Choose a vessel to see which berths can take it.';
        return `${v.name}: ${v.type}, ${v.length} m long, ${v.draft} m draft.`;
      }}
      fields={(values) => {
        const v = db.vessels.find((x) => x.id === values.vesselId);
        return [
          { name: 'vesselId', label: 'Vessel', type: 'select', full: true, disabled: Boolean(assignment), options: candidates.map((c) => [c.id, `${c.name} (${c.status})`]) },
          { name: 'berthId', label: 'Berth', type: 'select', full: true, options: berths.map((b) => [b.id, `${b.number}, ${b.type}${v && compatibilityIssues(b, v).length ? ' (not compatible)' : ''}`]) },
          { name: 'start', label: 'Expected arrival', type: 'datetime-local', disabled: active },
          { name: 'end', label: 'Expected departure', type: 'datetime-local' },
        ];
      }}
      onSubmit={(values) => run('saveAssignment', { ...values, id: assignment?.id }, 'Berth assignment saved')}
    />
  );
}
