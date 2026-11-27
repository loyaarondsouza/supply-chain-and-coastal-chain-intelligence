import { CircleAlert, CircleCheck, Info, LoaderCircle, OctagonAlert, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export const cx = (...c) => c.filter(Boolean).join(' ');

export function Button({ variant = 'secondary', icon: Icon, children, className, type = 'button', ...props }) {
  const styles = {
    primary: 'bg-accent text-accent-fg border-accent hover:opacity-90',
    secondary: 'bg-surface text-fg border-line hover:bg-surface-2',
    danger: 'bg-surface text-critical border-critical hover:bg-surface-2',
    ghost: 'border-transparent text-accent hover:bg-surface-2',
  };
  return (
    <button type={type} className={cx('inline-flex items-center justify-center gap-1.5 rounded border px-3 py-1.5 font-medium disabled:opacity-50', styles[variant], className)} {...props}>
      {Icon && <Icon size={16} aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({ label, icon: Icon, className, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-transparent hover:border-line hover:bg-surface-2 disabled:opacity-40', className)} {...props}>
      <Icon size={17} aria-hidden />
    </button>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="max-w-2xl text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, actions, children, className, flush }) {
  return (
    <section className={cx('min-w-0 rounded-md border border-line bg-surface', className)}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2">
          <h2 className="text-base font-semibold">{title}</h2>
          {actions}
        </div>
      )}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  );
}

/** A connected strip of readings, like an instrument panel. */
export function Readings({ items }) {
  return (
    <dl className="flex flex-wrap gap-px overflow-hidden rounded-md border border-line bg-line">
      {items.map((i) => (
        <div key={i.label} className={cx('flex-1 basis-38 px-4 py-3', i.highlight ? 'bg-highlight' : 'bg-surface')}>
          <dt className="text-muted">{i.label}</dt>
          <dd className="font-display text-2xl font-semibold">
            {i.to ? <Link to={i.to} className="hover:underline">{i.value}</Link> : i.value}
          </dd>
          {i.note && <dd className="text-xs text-muted">{i.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

const TONES = {
  good: ['text-good', CircleCheck], warn: ['text-warn', CircleAlert], serious: ['text-serious', TriangleAlert],
  critical: ['text-critical', OctagonAlert], info: ['text-accent', Info], neutral: ['text-muted', Info],
};
const TONE_OF = {
  available: 'good', occupied: 'info', reserved: 'warn', maintenance: 'neutral',
  incoming: 'info', waiting: 'warn', docked: 'good', departing: 'neutral', departed: 'neutral',
  scheduled: 'warn', active: 'info', completed: 'neutral', cancelled: 'neutral',
  Expected: 'neutral', Arrived: 'info', Unloading: 'info', Stored: 'good', Loading: 'info', Completed: 'good', 'On Hold': 'serious',
  Low: 'good', Moderate: 'warn', Medium: 'warn', High: 'serious', Critical: 'critical',
  Shortage: 'critical', Tight: 'warn', Balanced: 'good', 'Excess capacity': 'info',
};
/** Status is always shown as icon + word, never colour alone. */
export function Badge({ value, tone }) {
  const [color, Icon] = TONES[tone || TONE_OF[value] || 'neutral'];
  const label = String(value);
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap font-medium', color)}>
      <Icon size={14} aria-hidden />
      <span className="text-fg">{label.charAt(0).toUpperCase() + label.slice(1)}</span>
    </span>
  );
}

export function Meter({ value, label }) {
  const tone = value >= 95 ? 'bg-critical' : value >= 85 ? 'bg-serious' : 'bg-accent';
  return (
    <div className="flex items-center gap-2">
      <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2 min-w-20 flex-1 overflow-hidden rounded-sm bg-surface-2">
        <div className={cx('h-full', tone)} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="w-12 text-right tabular-nums">{Math.round(value)}%</span>
    </div>
  );
}

export function Details({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted">{label}</dt>
          <dd className="font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Timeline({ events }) {
  if (!events.length) return <EmptyState title="No history yet" />;
  return (
    <ol className="space-y-2 border-l border-line pl-4">
      {events.map((e, i) => (
        <li key={`${e.time}-${i}`}>
          <div className="font-medium">{e.title}</div>
          <div className="text-xs text-muted">{e.meta}</div>
        </li>
      ))}
    </ol>
  );
}

export function EmptyState({ title, hint, children }) {
  return (
    <div className="px-4 py-8 text-center">
      <p className="font-semibold">{title}</p>
      {hint && <p className="text-muted">{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function Loading({ label = 'Loading port data' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-24 text-muted">
      <LoaderCircle className="animate-spin" size={20} aria-hidden /> {label}
    </div>
  );
}

export function ErrorState({ message, onRetry, onReset }) {
  return (
    <div role="alert" className="mx-auto max-w-lg rounded-md border border-critical bg-surface p-5">
      <h2 className="text-lg font-semibold">Port data could not be loaded</h2>
      <p className="mt-1 text-muted">{message}</p>
      <div className="mt-3 flex gap-2">
        <Button variant="primary" onClick={onRetry}>Try again</Button>
        <Button variant="danger" onClick={onReset}>Restore sample data</Button>
      </div>
    </div>
  );
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap overflow-hidden rounded border border-line">
      {options.map((o) => {
        const [v, text] = Array.isArray(o) ? o : [o, o];
        return (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cx('px-3 py-1.5', value === v ? 'bg-accent text-accent-fg' : 'bg-surface hover:bg-surface-2')}>
            {text}
          </button>
        );
      })}
    </div>
  );
}

export function SearchBox({ value, onChange, label }) {
  return <input type="search" className="field !w-56" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />;
}

export function Select({ label, value, onChange, options }) {
  return (
    <select className="field !w-auto" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => {
        const [v, text] = Array.isArray(o) ? o : [o, o];
        return <option key={v} value={v}>{text}</option>;
      })}
    </select>
  );
}
