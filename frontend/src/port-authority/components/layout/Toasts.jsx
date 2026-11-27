import { usePort } from '../../context/PortContext.jsx';
import { Badge } from '../common/ui.jsx';

export default function Toasts() {
  const { toasts } = usePort();
  return (
    <div role="status" aria-live="polite" className="fixed right-3 bottom-3 z-[1300] space-y-2">
      {toasts.map((t) => (
        <div key={t.id} className="rounded-md border border-line bg-surface px-3 py-2 shadow-lg">
          <Badge value={t.message} tone={t.tone} />
        </div>
      ))}
    </div>
  );
}
