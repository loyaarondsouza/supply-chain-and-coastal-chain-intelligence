import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button, PageHeader, Select } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import CargoForm from '../../components/forms/CargoForm';
import Modal from '../../components/common/Modal';
import { CARGO_STATUSES, CATEGORIES } from '../../data/constants';
import { portName } from '../../data/ports';
import { fmtDate, fmtNum } from '../../utils/format';
import { downloadCsv } from '../../utils/csv';

export default function MyCargo() {
  const { cargo, addCargo, updateCargo, deleteCargo, can } = useApp();
  const [editing, setEditing] = useState(null); // null | 'new' | cargo
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState('');
  const [toast, setToast] = useState('');

  const rows = useMemo(() => cargo.filter((c) => (!cat || c.category === cat) && (!status || c.status === status)), [cargo, cat, status]);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  const cols = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Cargo', render: (c) => <div><p className="font-medium">{c.name}</p><p className="text-xs text-muted">{c.category}</p></div>, searchValue: (c) => `${c.name} ${c.category}` },
    { key: 'quantity', label: 'Quantity', render: (c) => `${fmtNum(c.quantity)} ${c.unit}` },
    { key: 'origin', label: 'Route', render: (c) => `${c.origin} → ${c.destination}`, sortValue: (c) => c.origin, searchValue: (c) => `${portName(c.origin)} ${portName(c.destination)}` },
    { key: 'weight', label: 'Weight', render: (c) => `${fmtNum(c.weight)} t` },
    { key: 'storage', label: 'Storage' },
    { key: 'status', label: 'Status', render: (c) => <Badge>{c.status}</Badge> },
    { key: 'createdAt', label: 'Registered', render: (c) => fmtDate(c.createdAt) },
    { key: 'actions', label: '', sortable: false, render: (c) => (
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" icon={Pencil} onClick={(e) => { e.stopPropagation(); setEditing(c); }} aria-label={`Edit ${c.name}`} />
        {can('delete') && <Button size="sm" variant="ghost" icon={Trash2} onClick={(e) => { e.stopPropagation(); setError(''); setRemoving(c); }} aria-label={`Delete ${c.name}`} />}
      </div>) },
  ];

  const save = (data) => {
    if (editing === 'new') { const c = addCargo(data); flash(`${c.id} registered.`); } else { updateCargo(editing.id, data); flash(`${editing.id} updated.`); }
    setEditing(null);
  };
  const confirmDelete = () => {
    const r = deleteCargo(removing.id);
    if (!r.ok) return setError(r.error);
    flash(`${removing.id} deleted.`); setRemoving(null);
  };

  return (
    <>
      <PageHeader title="My Cargo" subtitle="Everything your company has registered for coastal transport."
        actions={<>
          <Button variant="secondary" icon={Download} onClick={() => downloadCsv('my-cargo.csv', rows, [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Cargo' }, { key: 'category', label: 'Category' }, { key: 'quantity', label: 'Quantity' }, { key: 'unit', label: 'Unit' }, { key: 'origin', label: 'Origin' }, { key: 'destination', label: 'Destination' }, { key: 'status', label: 'Status' }])}>Export CSV</Button>
          <Button icon={Plus} onClick={() => setEditing('new')}>Register cargo</Button>
        </>} />
      <DataTable columns={cols} rows={rows} emptyTitle="No cargo registered" emptyText="Register your first cargo to start requesting transport." emptyAction={<Button icon={Plus} onClick={() => setEditing('new')}>Register cargo</Button>}
        filters={<>
          <div className="w-52"><Select aria-label="Filter by category" value={cat} onChange={(e) => setCat(e.target.value)} options={CATEGORIES} placeholder="All categories" /></div>
          <div className="w-44"><Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} options={CARGO_STATUSES} placeholder="All statuses" /></div>
        </>} />
      {editing && <CargoForm cargo={editing === 'new' ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
      {removing && (
        <Modal title="Delete cargo" onClose={() => setRemoving(null)} footer={<><Button variant="secondary" onClick={() => setRemoving(null)}>Keep cargo</Button><Button variant="danger" onClick={confirmDelete}>Delete cargo</Button></>}>
          <p className="text-sm">Delete <strong>{removing.name}</strong> ({removing.id})? This removes the record permanently.</p>
          {error && <p role="alert" className="mt-3 rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p>}
        </Modal>
      )}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-fg shadow-lg">{toast}</div>}
    </>
  );
}
