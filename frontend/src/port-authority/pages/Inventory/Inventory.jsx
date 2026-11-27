import { useState } from 'react';
import { ArrowLeftRight, Pencil, Plus, Trash2 } from 'lucide-react';
import DataTable from '../../components/tables/DataTable.jsx';
import TrendChart from '../../components/charts/TrendChart.jsx';
import Modal, { ConfirmDialog } from '../../components/common/Modal.jsx';
import FormModal from '../../components/forms/FormModal.jsx';
import { Badge, Button, Details, EmptyState, IconButton, Meter, PageHeader, Panel, Readings, Select } from '../../components/common/ui.jsx';
import { usePort } from '../../context/PortContext.jsx';
import { usePortData } from '../../hooks/usePortData.js';
import { useDetail } from '../../hooks/useDetail.js';
import { CARGO_CATEGORIES, STORAGE_KINDS } from '../../data/reference.js';
import { DAY, dateTime, dayKey, num, pct, shortDate, sum } from '../../utils/format.js';

const LONG_STAY = 21;

export default function Inventory() {
  const { run, portId, settings } = usePort();
  const { warehouses, transactions, metrics: m, cargo } = usePortData();
  const [selected, select] = useDetail();
  const [dialog, setDialog] = useState(null);
  const [filter, setFilter] = useState('all');
  const close = () => setDialog(null);
  const name = (id) => warehouses.find((w) => w.id === id)?.name || 'Removed area';
  const area = warehouses.find((w) => w.id === selected);
  const total = sum(warehouses, (w) => w.stock);
  const capacity = sum(warehouses, (w) => w.capacity);

  const alerts = warehouses.flatMap((w) => [
    ...(w.utilization >= settings.storageThreshold ? [{ id: `${w.id}-full`, level: w.utilization >= 95 ? 'Critical' : 'High', text: `${w.name} is ${pct(w.utilization)} full with ${num(w.free)} t free.` }] : []),
    ...(w.oldestDays >= LONG_STAY ? [{ id: `${w.id}-old`, level: 'Medium', text: `${w.name} holds stock that has been stored for ${w.oldestDays} days.` }] : []),
  ]);

  const byCategory = CARGO_CATEGORIES.map((c) => ({ category: c, stock: sum(warehouses.flatMap((w) => w.lots).filter((l) => l.category === c), (l) => l.quantity) }));
  const movement = Array.from({ length: 30 }, (_, i) => {
    const date = dayKey(Date.now() - (29 - i) * DAY);
    const day = transactions.filter((t) => dayKey(t.time) === date);
    return { date, added: sum(day.filter((t) => t.type === 'in'), (t) => t.quantity), removed: sum(day.filter((t) => t.type === 'out'), (t) => t.quantity) };
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Inventory" description="Warehouse, yard and tank stock, with every addition and removal.">
        <Button icon={Plus} onClick={() => setDialog({ type: 'warehouse' })}>Add warehouse</Button>
        <Button variant="primary" icon={ArrowLeftRight} onClick={() => setDialog({ type: 'adjust' })}>Record stock movement</Button>
      </PageHeader>
      <Readings items={[
        { label: 'Stock held', value: `${num(total)} t` }, { label: 'Total capacity', value: `${num(capacity)} t` },
        { label: 'Utilisation', value: pct(m.warehouseUtilization) }, { label: 'Storage alerts', value: alerts.length, highlight: alerts.length > 0 },
      ]} />
      <Panel title="Storage alerts" flush>
        {!alerts.length ? <EmptyState title="No storage alerts" /> : <ul>{alerts.map((a) => <li key={a.id} className="flex flex-wrap gap-3 border-b border-line px-4 py-2 last:border-0"><Badge value={a.level} /><span>{a.text}</span></li>)}</ul>}
      </Panel>
      <Panel title="Storage areas" flush>
        <DataTable caption="Storage areas" rows={warehouses} onRowClick={(w) => select(w.id)} empty="No storage areas" emptyHint="Add a warehouse to start recording stock." columns={[
          { key: 'name', label: 'Area' },
          { key: 'kind', label: 'Type' },
          { key: 'category', label: 'Cargo category', render: (w) => w.categories.join(', ') },
          { key: 'stock', label: 'Quantity (t)', numeric: true, render: (w) => num(w.stock) },
          { key: 'capacity', label: 'Capacity (t)', numeric: true, render: (w) => num(w.capacity) },
          { key: 'utilization', label: 'Utilisation', render: (w) => <div className="w-44"><Meter label={`${w.name} utilisation`} value={w.utilization} /></div> },
          { key: 'oldestDays', label: 'Longest stay (days)', numeric: true },
          { key: 'actions', label: '', render: (w) => <div className="flex"><IconButton label={`Edit ${w.name}`} icon={Pencil} onClick={() => setDialog({ type: 'warehouse', warehouse: w })} /><IconButton label={`Remove ${w.name}`} icon={Trash2} onClick={() => setDialog({ type: 'delete', warehouse: w })} /></div> },
        ]} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <TrendChart title="Stock by cargo category" data={byCategory} xKey="category" series={[{ key: 'stock', label: 'Stock', type: 'bar' }]} unit="t" />
        <TrendChart title="Additions and removals, 30 days" data={movement} series={[{ key: 'added', label: 'Added', type: 'bar' }, { key: 'removed', label: 'Removed', type: 'bar' }]} unit="t" />
      </div>
      <Panel title="Transaction history" actions={<Select label="Storage area" value={filter} onChange={setFilter} options={[['all', 'All areas'], ...warehouses.map((w) => [w.id, w.name])]} />} flush>
        <DataTable caption="Inventory transactions" rows={transactions.filter((t) => filter === 'all' || t.warehouseId === filter)} columns={[
          { key: 'time', label: 'Time', render: (t) => dateTime(t.time) },
          { key: 'reference', label: 'Reference' },
          { key: 'warehouseId', label: 'Area', render: (t) => name(t.warehouseId) },
          { key: 'category', label: 'Category' },
          { key: 'type', label: 'Movement', render: (t) => (t.type === 'in' ? 'Addition' : 'Removal') },
          { key: 'quantity', label: 'Quantity (t)', numeric: true, render: (t) => `${t.type === 'in' ? '+' : '−'}${num(t.quantity)}` },
        ]} />
      </Panel>

      {area && (
        <Modal side title={area.name} onClose={() => select(null)}>
          <Details items={[['Type', area.kind], ['Category', area.categories.join(', ')], ['Stock', `${num(area.stock)} t`], ['Free space', `${num(area.free)} t`]]} />
          <h3 className="mt-5 mb-2 text-base font-semibold">Storage duration by lot</h3>
          {!area.lots.length && <p className="text-muted">This area is empty.</p>}
          <ul className="divide-y divide-line">
            {[...area.lots].sort((a, b) => Date.parse(a.since) - Date.parse(b.since)).map((l) => (
              <li key={l.id} className="flex justify-between gap-3 py-2">
                <span>{num(l.quantity)} t<span className="block text-xs text-muted">{cargo.find((c) => c.id === l.cargoId)?.ref || 'General stock'}, since {shortDate(l.since)}</span></span>
                <span className="tabular-nums">{Math.floor((Date.now() - Date.parse(l.since)) / DAY)} days</span>
              </li>
            ))}
          </ul>
          <Button className="mt-4" variant="primary" onClick={() => setDialog({ type: 'adjust', warehouseId: area.id })}>Record stock movement</Button>
        </Modal>
      )}
      {dialog?.type === 'warehouse' && (
        <FormModal title={dialog.warehouse ? `Edit ${dialog.warehouse.name}` : 'Add warehouse'} submitLabel={dialog.warehouse ? 'Save warehouse' : 'Add warehouse'} onClose={close}
          initial={dialog.warehouse ? { ...dialog.warehouse, category: dialog.warehouse.categories[0] } : {}}
          fields={[{ name: 'name', label: 'Name' }, { name: 'kind', label: 'Storage type', type: 'select', options: STORAGE_KINDS }, { name: 'category', label: 'Cargo category', type: 'select', options: CARGO_CATEGORIES }, { name: 'capacity', label: 'Capacity (t)', type: 'number' }]}
          onSubmit={(v) => run('saveWarehouse', { ...v, id: dialog.warehouse?.id, portId }, 'Warehouse saved')} />
      )}
      {dialog?.type === 'adjust' && (
        <FormModal title="Record stock movement" submitLabel="Record movement" onClose={close} initial={{ warehouseId: dialog.warehouseId || '', type: 'in' }}
          fields={[
            { name: 'warehouseId', label: 'Storage area', type: 'select', full: true, options: warehouses.map((w) => [w.id, `${w.name} (${num(w.free)} t free)`]) },
            { name: 'type', label: 'Movement', type: 'select', options: [['in', 'Addition'], ['out', 'Removal']] },
            { name: 'quantity', label: 'Quantity (t)', type: 'number' },
            { name: 'reference', label: 'Document reference', full: true, hint: 'Goods receipt or delivery order number' },
          ]}
          onSubmit={(v) => run('adjustInventory', v, 'Stock movement recorded')} />
      )}
      {dialog?.type === 'delete' && <ConfirmDialog title="Remove warehouse" message={`Remove ${dialog.warehouse.name}? This cannot be undone.`} confirmLabel="Remove warehouse" onClose={close} onConfirm={() => run('deleteWarehouse', { id: dialog.warehouse.id }, 'Warehouse removed')} />}
    </div>
  );
}
