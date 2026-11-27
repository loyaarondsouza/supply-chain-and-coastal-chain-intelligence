import { useState } from 'react';
import { Anchor, Pencil, Plus, Trash2 } from 'lucide-react';
import BerthSchedule from './BerthSchedule.jsx';
import QuayPlan from '../../components/maps/QuayPlan.jsx';
import DataTable from '../../components/tables/DataTable.jsx';
import TrendChart from '../../components/charts/TrendChart.jsx';
import Modal, { ConfirmDialog } from '../../components/common/Modal.jsx';
import FormModal from '../../components/forms/FormModal.jsx';
import AssignmentForm from '../../components/forms/AssignmentForm.jsx';
import { Badge, Button, Details, IconButton, PageHeader, Panel, Readings, Segmented } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { useDetail } from '../../hooks/useDetail.js';
import { BERTH_TYPES } from '../../data/reference.js';
import { effectiveEnd, isLive } from '../../services/selectors.js';
import { DAY, dateTime, num, pct, sum } from '../../utils/format.js';

export default function BerthManagement() {
  const { run, portId } = usePort();
  const { berths, assignments, metrics: m, vesselName } = usePortData();
  const [selected, select] = useDetail();
  const [dialog, setDialog] = useState(null);
  const [status, setStatus] = useState('all');
  const close = () => setDialog(null);
  const rows = berths.filter((b) => status === 'all' || b.state.status === status);
  const berth = berths.find((b) => b.id === selected);

  // share of the next 72 hours already booked, per berth
  const now = Date.now();
  const booked = berths.map((b) => ({
    berth: b.number,
    booked: Math.round((sum(assignments.filter((a) => a.berthId === b.id && isLive(a)), (a) => Math.max(0, Math.min(effectiveEnd(a, now), now + 3 * DAY) - Math.max(Date.parse(a.start), now))) / (3 * DAY)) * 100),
  }));

  const bookingActions = (a) => a && (
    <div className="flex gap-2">
      <Button onClick={() => setDialog({ type: 'assign', assignment: a })}>Change</Button>
      {a.status === 'scheduled' && <Button variant="danger" onClick={() => setDialog({ type: 'cancel', assignment: a })}>Cancel booking</Button>}
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Berth management" description="Bookings are checked for overlap, vessel type, length, draft and deadweight.">
        <Button icon={Plus} onClick={() => setDialog({ type: 'berth' })}>Add berth</Button>
        <Button variant="primary" icon={Anchor} onClick={() => setDialog({ type: 'assign' })}>Assign berth</Button>
      </PageHeader>
      <Readings items={[
        { label: 'Available', value: m.availableBerths }, { label: 'Occupied', value: m.occupiedBerths }, { label: 'Reserved', value: m.reservedBerths },
        { label: 'Maintenance', value: m.maintenanceBerths }, { label: 'Utilisation now', value: pct(m.berthUtilization), note: 'Occupied / usable', highlight: true },
      ]} />
      <QuayPlan berths={berths} onSelect={(b) => select(b.id)} />
      <Panel title="Berth schedule" flush><BerthSchedule berths={berths} assignments={assignments} vesselName={vesselName} onSelect={(a) => setDialog({ type: 'assign', assignment: a })} /></Panel>
      <Panel title="Registered berths" actions={<Segmented label="Berth status" value={status} onChange={setStatus} options={[['all', 'All'], ['available', 'Available'], ['occupied', 'Occupied'], ['reserved', 'Reserved'], ['maintenance', 'Maintenance']]} />} flush>
        <DataTable caption="Berths" rows={rows} onRowClick={(b) => select(b.id)} columns={[
          { key: 'number', label: 'Berth' },
          { key: 'type', label: 'Type' },
          { key: 'status', label: 'Status', sort: (b) => b.state.status, render: (b) => <Badge value={b.state.status} /> },
          { key: 'capacity', label: 'Capacity (DWT)', numeric: true, render: (b) => num(b.capacity) },
          { key: 'maxLength', label: 'Max length (m)', numeric: true },
          { key: 'maxDraft', label: 'Max draft (m)', numeric: true },
          { key: 'vessel', label: 'Assigned vessel', sort: (b) => b.state.vessel?.name || '', render: (b) => b.state.vessel?.name || '—' },
          { key: 'start', label: 'Arrival', sort: (b) => b.state.assignment?.start || '', render: (b) => dateTime(b.state.assignment?.start) },
          { key: 'end', label: 'Departure', sort: (b) => b.state.assignment?.end || '', render: (b) => dateTime(b.state.assignment?.end) },
          { key: 'actions', label: '', render: (b) => <div className="flex"><IconButton label={`Edit berth ${b.number}`} icon={Pencil} onClick={() => setDialog({ type: 'berth', berth: b })} /><IconButton label={`Remove berth ${b.number}`} icon={Trash2} onClick={() => setDialog({ type: 'delete', berth: b })} /></div> },
        ]} />
      </Panel>
      <TrendChart title="Share of the next 72 hours booked" data={booked} xKey="berth" series={[{ key: 'booked', label: 'Booked', type: 'bar' }]} unit="%" />

      {berth && (
        <Modal side title={`Berth ${berth.number}`} onClose={() => select(null)}>
          <div className="mb-3"><Badge value={berth.state.status} /></div>
          <Details items={[['Type', berth.type], ['Capacity', `${num(berth.capacity)} DWT`], ['Max vessel length', `${berth.maxLength} m`], ['Max draft', `${berth.maxDraft} m`]]} />
          <h3 className="mt-5 mb-2 text-base font-semibold">Bookings</h3>
          {!berth.state.live.length && <p className="text-muted">No current or upcoming bookings.</p>}
          <ul className="space-y-3">
            {berth.state.live.map((a) => (
              <li key={a.id} className="rounded border border-line p-3">
                <div className="font-semibold">{vesselName(a.vesselId)}</div>
                <Badge value={a.status} />
                <div className="mb-2 text-muted">{dateTime(a.start)} to {dateTime(a.end)}</div>
                {bookingActions(a)}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <Button variant="primary" disabled={berth.maintenance} onClick={() => setDialog({ type: 'assign', berthId: berth.id })}>Assign to this berth</Button>
            <Button onClick={() => setDialog({ type: 'berth', berth })}>Edit berth</Button>
          </div>
        </Modal>
      )}
      {dialog?.type === 'assign' && <AssignmentForm assignment={dialog.assignment} berthId={dialog.berthId} onClose={close} />}
      {dialog?.type === 'berth' && (
        <FormModal title={dialog.berth ? `Edit berth ${dialog.berth.number}` : 'Add berth'} submitLabel={dialog.berth ? 'Save berth' : 'Add berth'} initial={dialog.berth || {}} onClose={close}
          fields={[
            { name: 'number', label: 'Berth number' }, { name: 'type', label: 'Berth type', type: 'select', options: BERTH_TYPES },
            { name: 'capacity', label: 'Capacity (DWT)', type: 'number' }, { name: 'maxLength', label: 'Max vessel length (m)', type: 'number' },
            { name: 'maxDraft', label: 'Max draft (m)', type: 'number' }, { name: 'maintenance', label: 'Under maintenance', type: 'checkbox' },
          ]}
          onSubmit={(v) => run('saveBerth', { ...v, id: dialog.berth?.id, portId }, 'Berth saved')} />
      )}
      {dialog?.type === 'cancel' && <ConfirmDialog title="Cancel booking" message={`Cancel the berth booking for ${vesselName(dialog.assignment.vesselId)}?`} confirmLabel="Cancel booking" onClose={close} onConfirm={() => run('cancelAssignment', { id: dialog.assignment.id }, 'Booking cancelled')} />}
      {dialog?.type === 'delete' && <ConfirmDialog title="Remove berth" message={`Remove berth ${dialog.berth.number}? This cannot be undone.`} confirmLabel="Remove berth" onClose={close} onConfirm={() => run('deleteBerth', { id: dialog.berth.id }, 'Berth removed')} />}
    </div>
  );
}
