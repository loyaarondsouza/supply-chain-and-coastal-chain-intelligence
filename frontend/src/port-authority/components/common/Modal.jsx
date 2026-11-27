import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button, IconButton, cx } from './ui.jsx';

/** Native <dialog> gives focus trapping, Escape to close and stacking for free. */
export default function Modal({ title, onClose, children, side = false, wide = false }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); opener?.focus?.(); };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); e.stopPropagation(); if (e.target === ref.current) onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className={cx('border border-line bg-surface p-0 text-fg backdrop:bg-black/50',
        side ? 'my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-md' : cx('m-auto max-h-[90dvh] w-[calc(100%-2rem)] rounded-md', wide ? 'max-w-3xl' : 'max-w-lg'))}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
        <h2 id={id} className="text-lg font-semibold">{title}</h2>
        <IconButton label="Close" icon={X} onClick={onClose} />
      </div>
      <div className="p-4">{children}</div>
    </dialog>,
    document.body,
  );
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); onClose(); } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p>{message}</p>
      {error && <p role="alert" className="mt-3 text-critical">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <Button onClick={onClose}>Keep as is</Button>
        <Button variant="danger" onClick={confirm} disabled={busy}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
