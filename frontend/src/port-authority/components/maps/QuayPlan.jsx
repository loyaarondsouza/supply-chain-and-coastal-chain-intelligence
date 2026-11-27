import { dateTime } from '../../utils/format.js';

/** Plan view of the quay. Berth widths and vessel lengths share one scale. */
export default function QuayPlan({ berths, onSelect }) {
  const SCALE = 0.55; // px per metre
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-water" tabIndex={0} aria-label="Quay plan. Scroll sideways to see all berths.">
      <ul className="flex w-max min-w-full items-stretch">
        {berths.map((b) => {
          const { status, vessel, assignment } = b.state;
          const width = b.maxLength * SCALE;
          const hull = vessel ? Math.min(vessel.length * SCALE, width - 8) : 0;
          const summary = `Berth ${b.number}, ${status}${vessel ? `, ${vessel.name}` : ''}`;
          return (
            <li key={b.id} className="shrink-0" style={{ width: Math.max(width, 108) }}>
              <button type="button" onClick={() => onSelect(b)} aria-label={summary} title={assignment ? `${summary}. ${dateTime(assignment.start)} to ${dateTime(assignment.end)}` : summary} className="flex h-full w-full flex-col text-left hover:bg-surface/40">
                <span className="flex h-20 flex-col justify-end px-1 pb-1">
                  {vessel && (
                    <>
                      <span className="truncate text-xs font-semibold">{vessel.name.replace('MV ', '')}</span>
                      <svg width={hull} height="22" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M0 3H84L100 11L84 19H0Z" fill={status === 'occupied' ? 'var(--accent)' : 'none'} stroke="var(--accent)" strokeWidth="2" strokeDasharray={status === 'reserved' ? '5 3' : undefined} vectorEffect="non-scaling-stroke" />
                      </svg>
                    </>
                  )}
                </span>
                <span className="block border-t-4 border-r border-t-fg border-r-line bg-surface px-2 py-1" style={status === 'maintenance' ? { backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 6px, var(--border) 6px 9px)' } : undefined}>
                  <span className="block font-display text-lg leading-tight font-semibold">{b.number}</span>
                  <span className={`block text-xs ${status === 'available' ? 'text-good' : status === 'reserved' ? 'text-warn' : 'text-muted'}`}>{status}</span>
                  <span className="block text-xs text-muted">{b.maxLength} m</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
