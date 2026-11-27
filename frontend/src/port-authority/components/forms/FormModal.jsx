import { useId, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { Button } from '../common/ui.jsx';

/**
 * Config-driven form. `fields` may be a function of the current values.
 * Required and number checks run here; business rules come back from the service as ValidationError.
 */
export default function FormModal({ title, fields, initial = {}, submitLabel, onSubmit, onClose, note }) {
  const base = useId();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const list = typeof fields === 'function' ? fields(values) : fields;

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
    setMessage('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    list.forEach((f) => {
      const v = values[f.name];
      if (!f.optional && f.type !== 'checkbox' && String(v ?? '').trim() === '') found[f.name] = 'This field is required.';
      else if (f.type === 'number' && String(v ?? '') !== '' && !(Number(v) > 0)) found[f.name] = 'Enter a number greater than 0.';
    });
    if (Object.keys(found).length) { setErrors(found); setMessage('Check the highlighted fields.'); return; }
    setBusy(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (e) {
      setErrors(e.fields || {});
      setMessage(e.message);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {note && <p className="mb-3 text-muted">{typeof note === 'function' ? note(values) : note}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((f) => {
            const id = `${base}-${f.name}`;
            const error = errors[f.name];
            const props = { id, className: 'field', value: values[f.name] ?? '', 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-err` : undefined, disabled: f.disabled, onChange: (e) => set(f.name, e.target.value) };
            if (f.type === 'checkbox') {
              return (
                <label key={f.name} className="flex items-center gap-2 sm:col-span-2">
                  <input type="checkbox" checked={Boolean(values[f.name])} onChange={(e) => set(f.name, e.target.checked)} /> {f.label}
                </label>
              );
            }
            return (
              <div key={f.name} className={f.full ? 'sm:col-span-2' : ''}>
                <label htmlFor={id} className="mb-1 block font-medium">{f.label}{f.optional ? ' (optional)' : ''}</label>
                {f.type === 'select' ? (
                  <select {...props}>
                    <option value="">Select</option>
                    {f.options.map((o) => {
                      const [v, text] = Array.isArray(o) ? o : [o, o];
                      return <option key={v} value={v}>{text}</option>;
                    })}
                  </select>
                ) : (
                  <input {...props} type={f.type || 'text'} step={f.type === 'number' ? 'any' : undefined} min={f.type === 'number' ? 0 : undefined} />
                )}
                {f.hint && !error && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
                {error && <p id={`${id}-err`} className="mt-1 text-xs text-critical">{error}</p>}
              </div>
            );
          })}
        </div>
        {message && <p role="alert" className="mt-3 text-critical">{message}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Saving' : submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
