import { useMemo, useState } from 'react';
import Modal from '../common/Modal';
import { Badge, Button, Field, Select } from '../common/ui';
import { ports } from '../../data/ports';
import { useApp } from '../../context/AppContext';
import { quotesFor } from '../../utils/pricing';
import { fmtDate, fmtINR, fmtNum, toInputDate } from '../../utils/format';

const portOpts = ports.map((p) => ({ value: p.id, label: `${p.name} (${p.city})` }));
const tomorrow = () => toInputDate(new Date(Date.now() + 86400e3).toISOString());

export default function RequestForm({ preset = {}, onSave, onClose }) {
  const { cargo } = useApp();
  const usable = cargo.filter((c) => c.status !== 'Delivered');
  const [f, setF] = useState({ cargoId: '', source: '', destination: '', quantity: '', date: tomorrow(), requirements: '', companyId: '', ...preset });
  const [err, setErr] = useState({});
  const sel = cargo.find((c) => c.id === f.cargoId);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const pickCargo = (e) => {
    const c = cargo.find((x) => x.id === e.target.value);
    setF((s) => ({ ...s, cargoId: e.target.value, ...(c ? { source: c.origin, destination: c.destination, quantity: c.quantity } : {}) }));
  };
  const options = useMemo(
    () => (sel && Number(f.quantity) > 0 ? quotesFor(f.source, f.destination, Number(f.quantity), sel.unit, new Date(f.date || Date.now()).toISOString()) : []),
    [f.source, f.destination, f.quantity, f.date, sel]
  );

  const submit = (send) => () => {
    const e = {};
    if (!f.cargoId) e.cargoId = 'Choose the cargo to move.';
    if (!f.source) e.source = 'Choose a source port.';
    if (!f.destination) e.destination = 'Choose a destination port.';
    else if (f.source === f.destination) e.destination = 'Destination must differ from the source.';
    const q = Number(f.quantity);
    if (!(q > 0)) e.quantity = 'Enter a quantity greater than 0.';
    else if (sel && q > sel.quantity) e.quantity = `Only ${fmtNum(sel.quantity)} ${sel.unit} is registered for this cargo.`;
    if (!f.date) e.date = 'Choose the expected transportation date.';
    else if (new Date(f.date) < new Date(toInputDate(new Date().toISOString()))) e.date = 'The date cannot be in the past.';
    setErr(e);
    if (Object.keys(e).length) return;
    const chosen = options.find((o) => o.company.id === f.companyId);
    onSave({ cargoId: f.cargoId, source: f.source, destination: f.destination, quantity: q, unit: sel.unit, date: new Date(f.date).toISOString(), requirements: f.requirements.trim() || 'Standard delivery.', companyId: f.companyId || null, estCost: chosen?.cost ?? null }, send);
  };

  return (
    <Modal title="New transportation request" onClose={onClose} wide
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="secondary" onClick={submit(false)}>Save as draft</Button><Button onClick={submit(true)}>{f.companyId ? 'Submit to selected company' : 'Submit to all companies'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Cargo" error={err.cargoId}><Select value={f.cargoId} onChange={pickCargo} placeholder="Choose cargo" error={err.cargoId} options={usable.map((c) => ({ value: c.id, label: `${c.id} · ${c.name} (${fmtNum(c.quantity)} ${c.unit})` }))} /></Field></div>
        <Field label="Source port" error={err.source}><Select value={f.source} onChange={set('source')} options={portOpts} placeholder="Choose port" error={err.source} /></Field>
        <Field label="Destination port" error={err.destination}><Select value={f.destination} onChange={set('destination')} options={portOpts} placeholder="Choose port" error={err.destination} /></Field>
        <Field label={`Quantity${sel ? ` (${sel.unit})` : ''}`} error={err.quantity}><input type="number" min="0" className={`input ${err.quantity ? 'input-error' : ''}`} value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Expected transportation date" error={err.date}><input type="date" className={`input ${err.date ? 'input-error' : ''}`} value={f.date} onChange={set('date')} /></Field>
        <div className="sm:col-span-2"><Field label="Delivery requirements" hint="Optional. For example: delivery window, port gate hours, documentation needs."><textarea rows={2} className="input" value={f.requirements} onChange={set('requirements')} /></Field></div>
      </div>

      <div className="mt-5">
        <h3 className="text-sm font-semibold">Available transportation options</h3>
        <p className="mb-2 text-xs text-muted">Simulated estimates for this lane. Pick one to send your request to that company only, or leave it to send to all.</p>
        {options.length === 0 ? <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">Choose cargo, ports and quantity to see options.</p> : (
          <ul className="space-y-2">
            {options.map((o) => {
              const on = f.companyId === o.company.id;
              return (
                <li key={o.company.id}>
                  <button type="button" aria-pressed={on} onClick={() => setF((s) => ({ ...s, companyId: on ? '' : o.company.id }))}
                    className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-left ${on ? 'border-primary bg-primary/10' : 'border-line hover:bg-surface2'}`}>
                    <span><span className="block text-sm font-medium">{o.company.name}</span><span className="text-xs text-muted">{o.company.vessel} · departs {fmtDate(o.departure)} · {Math.round(o.hours / 24 * 10) / 10} days</span></span>
                    <span className="flex items-center gap-3"><Badge>{o.company.risk}</Badge><span className="font-display font-semibold">{fmtINR(o.cost)}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
