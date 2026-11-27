import { useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../../components/tables/DataTable.jsx';
import Modal, { ConfirmDialog } from '../../components/common/Modal.jsx';
import FormModal from '../../components/forms/FormModal.jsx';
import { Badge, Button, Details, Meter, PageHeader, Panel, Readings, SearchBox, Select, Timeline } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { useDetail } from '../../hooks/useDetail.js';
import { CARGO_CATEGORIES, CARGO_STATUSES, CARGO_TRANSITIONS } from '../../data/reference.js';
import { dateTime, num, sum, toLocalInput } from '../../utils/format.js';

const nextStatuses = (c) => (c.status === 'On Hold' ? [c.previousStatus || 'Expected'] : CARGO_TRANSITIONS[c.status]);

export default function CargoOperations() {
  const { run, portId, port } = usePort();
  const { cargo, activeVessels, warehouses, vesselName } = usePortData();
  const [selected, select] = useDetail();
  const [dialog, setDialog] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const close = () => setDialog(null);
  const q = query.trim().toLowerCase();
  const rows = cargo.filter((c) => (category === 'all' || c.category === category) && (status === 'all' || c.status === status) &&
    `${c.ref} ${c.owner} ${c.origin} ${c.destination} ${vesselName(c.vesselId)}`.toLowerCase().includes(q));
  const record = cargo.find((c) => c.id === selected);
  const store = (id) => warehouses.find((w) => w.id === id)?.name || '—';

  const actions = (c) => (
    <div className="flex flex-wrap gap-1">
      {c.status === 'Expected' && <Button onClick={() => setDialog({ type: 'arrive', cargo: c })}>Record arrival</Button>}
      {['Arrived', 'Unloading'].includes(c.status) && <Button onClick={() => setDialog({ type: 'unload', cargo: c })}>Record unloading</Button>}
      {['Stored', 'Loading'].includes(c.status) && <Button onClick={() => setDialog({ type: 'load', cargo: c })}>Record loading</Button>}
      {c.status !== 'Completed' && <Button variant="ghost" onClick={() => setDialog({ type: 'status', cargo: c })}>Update status</Button>}
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Cargo operations" description={`Consignments handled through ${port.name}.`}>
        <Button variant="primary" icon={Plus} onClick={() => setDialog({ type: 'register' })}>Register cargo</Button>
      </PageHeader>
      <Readings items={[
        { label: 'Expected', value: cargo.filter((c) => c.status === 'Expected').length },
        { label: 'Being handled', value: cargo.filter((c) => ['Arrived', 'Unloading', 'Loading'].includes(c.status)).length },
        { label: 'In storage', value: `${num(sum(cargo, (c) => c.unloaded - c.loaded))} t` },
        { label: 'On hold', value: cargo.filter((c) => c.status === 'On Hold').length, highlight: true },
      ]} />
      <div className="flex flex-wrap gap-2">
        <SearchBox label="Search reference, owner, vessel" value={query} onChange={setQuery} />
        <Select label="Category" value={category} onChange={setCategory} options={[['all', 'All categories'], ...CARGO_CATEGORIES]} />
        <Select label="Status" value={status} onChange={setStatus} options={[['all', 'All statuses'], ...CARGO_STATUSES]} />
      </div>
      <Panel flush>
        <DataTable caption="Cargo records" rows={rows} onRowClick={(c) => select(c.id)} columns={[
          { key: 'ref', label: 'Reference' },
          { key: 'category', label: 'Category' },
          { key: 'quantity', label: 'Quantity (t)', numeric: true, render: (c) => num(c.quantity) },
          { key: 'owner', label: 'Owner' },
          { key: 'origin', label: 'Origin' },
          { key: 'destination', label: 'Destination' },
          { key: 'status', label: 'Status', render: (c) => <Badge value={c.status} /> },
          { key: 'unloaded', label: 'Unloaded (t)', numeric: true, render: (c) => num(c.unloaded) },
          { key: 'loaded', label: 'Loaded (t)', numeric: true, render: (c) => num(c.loaded) },
          { key: 'actions', label: '', render: actions },
        ]} />
      </Panel>

      {record && (
        <Modal side title={`Shipment ${record.ref}`} onClose={() => select(null)}>
          <div className="mb-3"><Badge value={record.status} /></div>
          <Details items={[['Category', record.category], ['Quantity', `${num(record.quantity)} t`], ['Owner', record.owner], ['Vessel', vesselName(record.vesselId)], ['Origin', record.origin], ['Destination', record.destination], ['Storage area', store(record.warehouseId)], ['Expected', dateTime(record.expectedAt)], ['Arrived', dateTime(record.arrivedAt)]]} />
          <div className="mt-4 space-y-2">
            <div>Unloaded {num(record.unloaded)} t<Meter label="Unloaded" value={(record.unloaded / record.quantity) * 100} /></div>
            <div>Loaded {num(record.loaded)} t<Meter label="Loaded" value={(record.loaded / record.quantity) * 100} /></div>
          </div>
          <div className="mt-4">{actions(record)}</div>
          {!record.arrivedAt && record.unloaded === 0 && <Button className="mt-2" variant="danger" onClick={() => setDialog({ type: 'delete', cargo: record })}>Delete record</Button>}
          <h3 className="mt-6 mb-2 text-base font-semibold">Movement history</h3>
          <Timeline events={[...record.history].reverse().map((h) => ({ time: h.time, title: h.event, meta: dateTime(h.time) }))} />
        </Modal>
      )}

      {dialog?.type === 'register' && (
        <FormModal title="Register incoming cargo" submitLabel="Register cargo" onClose={close} initial={{ destination: port.name, expectedAt: toLocalInput(Date.now() + 86400e3) }}
          fields={(v) => [
            { name: 'category', label: 'Cargo category', type: 'select', options: CARGO_CATEGORIES },
            { name: 'quantity', label: 'Quantity (t)', type: 'number' },
            { name: 'owner', label: 'Cargo owner', full: true },
            { name: 'origin', label: 'Origin' }, { name: 'destination', label: 'Destination' },
            { name: 'vesselId', label: 'Carrying vessel', type: 'select', options: activeVessels.filter((x) => x.status !== 'departing').map((x) => [x.id, x.name]) },
            { name: 'warehouseId', label: 'Storage area', type: 'select', hint: 'Choose a category first', options: warehouses.filter((w) => w.categories.includes(v.category)).map((w) => [w.id, `${w.name} (${num(w.free)} t free)`]) },
            { name: 'expectedAt', label: 'Expected arrival', type: 'datetime-local', full: true },
          ]}
          onSubmit={(v) => run('registerCargo', { ...v, portId }, 'Cargo registered')} />
      )}
      {dialog?.type === 'arrive' && <ConfirmArrival cargo={dialog.cargo} onClose={close} />}
      {dialog?.type === 'status' && (
        <FormModal title={`Update status of ${dialog.cargo.ref}`} submitLabel="Update status" onClose={close} note={`Current status: ${dialog.cargo.status}. Quantities change through loading and unloading records.`}
          fields={[{ name: 'status', label: 'New status', type: 'select', full: true, options: nextStatuses(dialog.cargo) }, { name: 'note', label: 'Note', full: true, optional: true }]}
          onSubmit={(v) => run('setCargoStatus', { id: dialog.cargo.id, status: v.status, note: v.note }, 'Status updated')} />
      )}
      {['unload', 'load'].includes(dialog?.type) && (() => {
        const c = cargo.find((x) => x.id === dialog.cargo.id) || dialog.cargo;
        const unload = dialog.type === 'unload';
        const remaining = unload ? c.quantity - c.unloaded : c.unloaded - c.loaded;
        return (
          <FormModal title={`Record ${unload ? 'unloading' : 'loading'} for ${c.ref}`} submitLabel={`Record ${unload ? 'unloading' : 'loading'}`} onClose={close}
            note={`${num(remaining)} t ${unload ? 'still on board. Stock is added to' : 'ready to load from'} ${store(c.warehouseId)}.`}
            fields={[{ name: 'quantity', label: 'Quantity (t)', type: 'number', full: true }]}
            onSubmit={(v) => run('recordHandling', { id: c.id, operation: dialog.type, quantity: v.quantity }, `${unload ? 'Unloading' : 'Loading'} recorded`)} />
        );
      })()}
      {dialog?.type === 'delete' && <ConfirmDialog title="Delete cargo record" message={`Delete ${dialog.cargo.ref}? This cannot be undone.`} confirmLabel="Delete record" onClose={close} onConfirm={async () => { await run('deleteCargo', { id: dialog.cargo.id }, 'Record deleted'); select(null); }} />}
    </div>
  );
}

function ConfirmArrival({ cargo, onClose }) {
  const { run } = usePort();
  return (
    <FormModal title={`Record arrival of ${cargo.ref}`} submitLabel="Record arrival" onClose={onClose} note={`${num(cargo.quantity)} t of ${cargo.category} for ${cargo.owner}.`}
      fields={[{ name: 'note', label: 'Note', full: true, optional: true }]}
      onSubmit={(v) => run('setCargoStatus', { id: cargo.id, status: 'Arrived', note: v.note }, 'Arrival recorded')} />
  );
}
