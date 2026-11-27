import { Loader2, Inbox, AlertTriangle } from 'lucide-react';

export function Button({ variant = 'primary', size = 'md', icon: Icon, children, className = '', ...p }) {
  const v = {
    primary: 'bg-primary text-primary-fg hover:opacity-90',
    secondary: 'border border-line bg-surface text-ink hover:bg-surface2',
    ghost: 'text-muted hover:bg-surface2 hover:text-ink',
    danger: 'bg-danger text-primary-fg hover:opacity-90',
  }[variant];
  const s = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm';
  return (
    <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}>
      {Icon && <Icon size={size === 'sm' ? 14 : 16} aria-hidden />}{children}
    </button>
  );
}

const TONES = {
  success: 'bg-success/15 text-success', warning: 'bg-warning/15 text-warning', danger: 'bg-danger/15 text-danger',
  info: 'bg-info/15 text-info', neutral: 'bg-surface2 text-muted',
};
const STATUS_TONE = {
  Delivered: 'success', Completed: 'success', Accepted: 'success', 'In transit': 'info', Loading: 'info', Unloading: 'info', Submitted: 'info', 'Under review': 'warning',
  Scheduled: 'neutral', Draft: 'neutral', Registered: 'neutral', 'Awaiting transport': 'warning', 'Stored at port': 'neutral', Rejected: 'danger', Cancelled: 'danger', Delayed: 'danger',
  Low: 'success', Moderate: 'warning', High: 'danger',
};
export const Badge = ({ tone, children }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone ?? STATUS_TONE[children] ?? 'neutral']}`}>{children}</span>
);

export function Card({ title, action, children, className = '', pad = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-base font-semibold">{title}</h2>{action}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-semibold">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}</div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone }) {
  return (
    <div className="card flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted">{hint}</p>}
      </div>
      {Icon && <span className={`rounded-lg p-2 ${TONES[tone ?? 'info']}`}><Icon size={18} aria-hidden /></span>}
    </div>
  );
}

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const Select = ({ options, placeholder, error, ...p }) => (
  <select {...p} className={`input ${error ? 'input-error' : ''}`}>
    {placeholder && <option value="">{placeholder}</option>}
    {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
  </select>
);

export const Spinner = ({ label = 'Loading' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted" role="status"><Loader2 className="animate-spin" size={18} />{label}…</div>
);
export const EmptyState = ({ title, text, action }) => (
  <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
    <Inbox size={28} className="text-muted" aria-hidden /><p className="font-medium">{title}</p>
    {text && <p className="max-w-sm text-sm text-muted">{text}</p>}{action}
  </div>
);
export const ErrorState = ({ text, onRetry }) => (
  <div className="flex flex-col items-center gap-2 px-6 py-14 text-center" role="alert">
    <AlertTriangle size={28} className="text-danger" aria-hidden /><p className="font-medium">Something went wrong</p>
    <p className="max-w-sm text-sm text-muted">{text}</p>{onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
  </div>
);
