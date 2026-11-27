import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPinned } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button, PageHeader, Select } from '../../components/common/ui';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { SHIPMENT_STATUSES } from '../../data/constants';
import { companyById } from '../../data/companies';
import { portName } from '../../data/ports';
import { fmtDate, fmtDateTime, fmtNum } from '../../utils/format';

export default function MyShipments() {
  const { shipments, cargo } = useApp();
  const [status, setStatus] = useState('');
  const [openId, setOpenId] = useState(null);
  const rows = useMemo(() => shipments.filter((s) => !status || s.status === status), [shipments, status]);
  const cargoOf = (s) => cargo.find((c) => c.id === s.cargoId);
  const open = shipments.find((s) => s.id === openId);

  const cols = [
    { key: 'id', label: 'Shipment' },
    { key: 'cargoId', label: 'Cargo', render: (s) => cargoOf(s)?.name ?? s.cargoId, sortValue: (s) => cargoOf(s)?.name ?? '' },
    { key: 'companyId', label: 'Shipping company', render: (s) => companyById(s.companyId)?.name, sortValue: (s) => companyById(s.companyId)?.name },
    { key: 'vessel', label: 'Vessel' },
    { key: 'source', label: 'Route', render: (s) => `${s.source} → ${s.destination}`, searchValue: (s) => `${portName(s.source)} ${portName(s.destination)}` },
    { key: 'quantity', label: 'Quantity', render: (s) => `${fmtNum(s.quantity)} ${s.unit}` },
    { key: 'departure', label: 'Departure', render: (s) => fmtDate(s.departure) },
    { key: 'eta', label: 'ETA', render: (s) => <span>{fmtDate(s.eta)}{s.flags.delayed && <span className="ml-1 text-xs text-danger">delayed</span>}</span> },
    { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
  ];

  return (
    <>
      <PageHeader title="My Shipments" subtitle="Shipments booked for your company. Select a row for cargo details and history." />
      <DataTable columns={cols} rows={rows} onRowClick={(s) => setOpenId(s.id)} emptyTitle="No shipments yet" emptyText="Shipments appear here once a shipping company accepts your request."
        filters={<div className="w-44"><Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} options={SHIPMENT_STATUSES} placeholder="All statuses" /></div>} />
      {open && (
        <Modal title={`Shipment ${open.id}`} onClose={() => setOpenId(null)} footer={<>{open.status !== 'Delivered' && <Link to={`/track?id=${open.id}`}><Button icon={MapPinned}>Track on map</Button></Link>}<Button variant="secondary" onClick={() => setOpenId(null)}>Close</Button></>}>
          <div className="mb-4 flex items-center gap-2"><Badge>{open.status}</Badge>{open.flags.delayed && <Badge tone="danger">Delayed</Badge>}</div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted">Cargo</dt><dd>{cargoOf(open)?.name}</dd></div>
            <div><dt className="text-muted">Category</dt><dd>{cargoOf(open)?.category}</dd></div>
            <div><dt className="text-muted">Company</dt><dd>{companyById(open.companyId)?.name}</dd></div>
            <div><dt className="text-muted">Vessel</dt><dd>{open.vessel}</dd></div>
            <div><dt className="text-muted">From</dt><dd>{portName(open.source)}</dd></div>
            <div><dt className="text-muted">To</dt><dd>{portName(open.destination)}</dd></div>
            <div><dt className="text-muted">Departure</dt><dd>{fmtDate(open.departure)}</dd></div>
            <div><dt className="text-muted">Estimated arrival</dt><dd>{fmtDateTime(open.eta)}</dd></div>
          </dl>
          <h3 className="mb-2 mt-5 text-sm font-semibold">Shipment history</h3>
          <ol className="space-y-2 border-l border-line pl-4">
            {[...open.history].reverse().map((h, i) => <li key={i} className="text-sm"><span className="font-medium">{h.event}</span> <span className="text-muted">· {fmtDateTime(h.at)}</span></li>)}
          </ol>
        </Modal>
      )}
    </>
  );
}
