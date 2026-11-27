import { useMemo, useState } from 'react';
import { Plus, Send, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button, PageHeader, Select } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import RequestForm from '../../components/forms/RequestForm';
import Modal from '../../components/common/Modal';
import { PENDING, REQUEST_STATUSES } from '../../data/constants';
import { companyById } from '../../data/companies';
import { portName } from '../../data/ports';
import { fmtDate, fmtDateTime, fmtINR, fmtNum } from '../../utils/format';

export default function TransportationRequests() {
  const { requests, cargo, createRequest, submitRequest, cancelRequest } = useApp();
  const [creating, setCreating] = useState(false);
  const [view, setView] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [status, setStatus] = useState('');
  const [toast, setToast] = useState('');
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 3000); };
  const rows = useMemo(() => requests.filter((r) => !status || r.status === status), [requests, status]);
  const cargoName = (id) => cargo.find((c) => c.id === id)?.name ?? id;
  const live = view ? requests.find((r) => r.id === view.id) : null;

  const cols = [
    { key: 'id', label: 'Request' },
    { key: 'cargoId', label: 'Cargo', render: (r) => cargoName(r.cargoId) },
    { key: 'source', label: 'Route', render: (r) => `${r.source} → ${r.destination}`, searchValue: (r) => `${portName(r.source)} ${portName(r.destination)}` },
    { key: 'quantity', label: 'Quantity', render: (r) => `${fmtNum(r.quantity)} ${r.unit}` },
    { key: 'date', label: 'Transport date', render: (r) => fmtDate(r.date) },
    { key: 'companyId', label: 'Company', render: (r) => (r.companyId ? companyById(r.companyId)?.name : 'All companies'), sortValue: (r) => r.companyId ?? '' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { key: 'actions', label: '', sortable: false, render: (r) => (
      <div className="flex gap-1">
        {r.status === 'Draft' && <Button size="sm" variant="secondary" icon={Send} onClick={(e) => { e.stopPropagation(); submitRequest(r.id); flash(`${r.id} submitted.`); }}>Submit</Button>}
        {PENDING.includes(r.status) && <Button size="sm" variant="ghost" icon={XCircle} onClick={(e) => { e.stopPropagation(); setCancelling(r); }}>Cancel</Button>}
      </div>) },
  ];

  return (
    <>
      <PageHeader title="Transportation Requests" subtitle="Requests move from submission to review to acceptance. Submitted requests are processed by a simulation until the backend is connected."
        actions={<Button icon={Plus} onClick={() => setCreating(true)}>New request</Button>} />
      <DataTable columns={cols} rows={rows} onRowClick={setView} emptyTitle="No transportation requests" emptyText="Create a request to ask shipping companies to move your cargo." emptyAction={<Button icon={Plus} onClick={() => setCreating(true)}>New request</Button>}
        filters={<div className="w-44"><Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} options={REQUEST_STATUSES} placeholder="All statuses" /></div>} />

      {creating && <RequestForm onClose={() => setCreating(false)} onSave={(d, send) => { const r = createRequest(d, send); flash(send ? `${r.id} submitted.` : `${r.id} saved as draft.`); setCreating(false); }} />}

      {live && (
        <Modal title={`Request ${live.id}`} onClose={() => setView(null)} footer={<Button variant="secondary" onClick={() => setView(null)}>Close</Button>}>
          <div className="mb-4 flex items-center justify-between"><Badge>{live.status}</Badge><span className="text-sm text-muted">{fmtDate(live.date)}</span></div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted">Cargo</dt><dd>{cargoName(live.cargoId)}</dd></div>
            <div><dt className="text-muted">Quantity</dt><dd>{fmtNum(live.quantity)} {live.unit}</dd></div>
            <div><dt className="text-muted">From</dt><dd>{portName(live.source)}</dd></div>
            <div><dt className="text-muted">To</dt><dd>{portName(live.destination)}</dd></div>
            <div><dt className="text-muted">Company</dt><dd>{live.companyId ? companyById(live.companyId)?.name : 'All companies'}</dd></div>
            <div><dt className="text-muted">Estimated cost (simulated)</dt><dd>{live.estCost ? fmtINR(live.estCost) : '—'}</dd></div>
            <div className="col-span-2"><dt className="text-muted">Delivery requirements</dt><dd>{live.requirements}</dd></div>
            {live.reason && <div className="col-span-2 rounded-lg bg-danger/10 p-3 text-danger">{live.reason}</div>}
          </dl>
          <h3 className="mb-2 mt-5 text-sm font-semibold">Request history</h3>
          <ol className="space-y-2 border-l border-line pl-4">
            {[...live.history].reverse().map((h, i) => <li key={i} className="text-sm"><span className="font-medium">{h.status}</span> <span className="text-muted">· {fmtDateTime(h.at)}</span></li>)}
          </ol>
        </Modal>
      )}

      {cancelling && (
        <Modal title="Cancel request" onClose={() => setCancelling(null)} footer={<><Button variant="secondary" onClick={() => setCancelling(null)}>Keep request</Button><Button variant="danger" onClick={() => { cancelRequest(cancelling.id); flash(`${cancelling.id} cancelled.`); setCancelling(null); }}>Cancel request</Button></>}>
          <p className="text-sm">Cancel request <strong>{cancelling.id}</strong>? Shipping companies will be told it is withdrawn.</p>
        </Modal>
      )}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-fg shadow-lg">{toast}</div>}
    </>
  );
}
