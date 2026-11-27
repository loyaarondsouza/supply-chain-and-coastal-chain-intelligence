import { useState } from 'react';
import Modal from '../common/Modal';
import { Button, Field, Select } from '../common/ui';
import { CATEGORIES, HANDLING, STORAGE, UNITS } from '../../data/constants';
import { ports } from '../../data/ports';

const blank = { name: '', category: '', quantity: '', unit: 'tons', origin: '', destination: '', weight: '', l: '', w: '', h: '', storage: '', handling: [] };
const portOpts = ports.map((p) => ({ value: p.id, label: `${p.name} (${p.city})` }));

export default function CargoForm({ cargo, onSave, onClose }) {
  const [f, setF] = useState(cargo ? { ...cargo, l: cargo.dims.l, w: cargo.dims.w, h: cargo.dims.h } : blank);
  const [err, setErr] = useState({});
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const num = (v) => v !== '' && !Number.isNaN(Number(v));

  const submit = () => {
    const e = {};
    if (f.name.trim().length < 3) e.name = 'Enter a cargo name of at least 3 characters.';
    if (!f.category) e.category = 'Choose a category.';
    if (!num(f.quantity) || Number(f.quantity) <= 0) e.quantity = 'Enter a quantity greater than 0.';
    if (!f.origin) e.origin = 'Choose an origin port.';
    if (!f.destination) e.destination = 'Choose a destination port.';
    else if (f.origin === f.destination) e.destination = 'Destination must differ from the origin.';
    if (!num(f.weight) || Number(f.weight) <= 0) e.weight = 'Enter the total weight in tons.';
    if (['l', 'w', 'h'].some((k) => !num(f[k]) || Number(f[k]) < 0)) e.dims = 'Enter length, width and height in metres (0 for bulk cargo).';
    if (!f.storage) e.storage = 'Choose a storage requirement.';
    setErr(e);
    if (Object.keys(e).length) return;
    onSave({
      name: f.name.trim(), category: f.category, quantity: Number(f.quantity), unit: f.unit, origin: f.origin, destination: f.destination,
      weight: Number(f.weight), dims: { l: Number(f.l), w: Number(f.w), h: Number(f.h) }, storage: f.storage, handling: f.handling,
    });
  };
  const toggle = (h) => setF((s) => ({ ...s, handling: s.handling.includes(h) ? s.handling.filter((x) => x !== h) : [...s.handling, h] }));

  return (
    <Modal title={cargo ? `Edit ${cargo.id}` : 'Register cargo'} onClose={onClose} wide
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{cargo ? 'Save changes' : 'Register cargo'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Cargo name" error={err.name}><input className={`input ${err.name ? 'input-error' : ''}`} value={f.name} onChange={set('name')} /></Field></div>
        <Field label="Category" error={err.category}><Select value={f.category} onChange={set('category')} options={CATEGORIES} placeholder="Choose category" error={err.category} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity" error={err.quantity}><input type="number" min="0" className={`input ${err.quantity ? 'input-error' : ''}`} value={f.quantity} onChange={set('quantity')} /></Field>
          <Field label="Unit"><Select value={f.unit} onChange={set('unit')} options={UNITS} /></Field>
        </div>
        <Field label="Origin port" error={err.origin}><Select value={f.origin} onChange={set('origin')} options={portOpts} placeholder="Choose port" error={err.origin} /></Field>
        <Field label="Destination port" error={err.destination}><Select value={f.destination} onChange={set('destination')} options={portOpts} placeholder="Choose port" error={err.destination} /></Field>
        <Field label="Total weight (tons)" error={err.weight}><input type="number" min="0" className={`input ${err.weight ? 'input-error' : ''}`} value={f.weight} onChange={set('weight')} /></Field>
        <Field label="Dimensions L × W × H (m)" error={err.dims}>
          <div className="grid grid-cols-3 gap-2">{['l', 'w', 'h'].map((k) => <input key={k} type="number" min="0" step="0.1" aria-label={k} className={`input ${err.dims ? 'input-error' : ''}`} value={f[k]} onChange={set(k)} />)}</div>
        </Field>
        <div className="sm:col-span-2"><Field label="Storage requirement" error={err.storage}><Select value={f.storage} onChange={set('storage')} options={STORAGE} placeholder="Choose storage" error={err.storage} /></Field></div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">Handling requirements</legend>
          <div className="flex flex-wrap gap-2">
            {HANDLING.map((h) => (
              <button type="button" key={h} aria-pressed={f.handling.includes(h)} onClick={() => toggle(h)}
                className={`rounded-full border px-3 py-1 text-sm ${f.handling.includes(h) ? 'border-primary bg-primary text-primary-fg' : 'border-line text-muted hover:bg-surface2'}`}>{h}</button>
            ))}
          </div>
        </fieldset>
      </div>
    </Modal>
  );
}
