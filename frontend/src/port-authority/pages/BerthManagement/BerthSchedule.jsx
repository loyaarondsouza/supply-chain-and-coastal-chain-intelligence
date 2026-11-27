import { HOUR, dateTime, shortDate } from '../../utils/format.js';
import { effectiveEnd, isLive } from '../../services/selectors.js';

const DAYS = 5;

/** Timeline from 12 hours ago, one row per berth. Select a bar to change that booking. */
export default function BerthSchedule({ berths, assignments, vesselName, onSelect }) {
  const now = Date.now();
  const from = now - 12 * HOUR;
  const span = DAYS * 24 * HOUR;
  const at = (t) => Math.max(0, Math.min(100, ((t - from) / span) * 100));
  const midnights = Array.from({ length: DAYS }, (_, i) => { const d = new Date(from); d.setHours(24 * (i + 1), 0, 0, 0); return d.getTime(); }).filter((t) => t < from + span);
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[46rem]">
        <div className="relative ml-20 h-6 text-xs text-muted">
          {midnights.map((t) => <span key={t} className="absolute border-l border-line pl-1" style={{ left: `${at(t)}%` }}>{shortDate(t)}</span>)}
        </div>
        {berths.map((b) => (
          <div key={b.id} className="flex items-center border-t border-line">
            <div className="w-20 shrink-0 px-3 font-semibold">{b.number}</div>
            <div className="relative h-9 flex-1" style={b.maintenance ? { backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 8px, var(--border) 8px 10px)' } : undefined}>
              {midnights.map((t) => <span key={t} className="absolute inset-y-0 border-l border-line" style={{ left: `${at(t)}%` }} />)}
              {assignments.filter((a) => a.berthId === b.id && isLive(a)).map((a) => {
                const left = at(Date.parse(a.start));
                const width = at(effectiveEnd(a, now)) - left;
                if (width <= 0) return null;
                const label = `${vesselName(a.vesselId)}, ${a.status}, ${dateTime(a.start)} to ${dateTime(a.end)}`;
                return (
                  <button key={a.id} type="button" title={label} aria-label={`Change booking: ${label}`} onClick={() => onSelect(a)}
                    className={`absolute inset-y-1 overflow-hidden rounded-sm border px-1 text-left text-xs whitespace-nowrap ${a.status === 'active' ? 'border-accent bg-accent text-accent-fg' : 'border-dashed border-highlight-line bg-highlight'}`}
                    style={{ left: `${left}%`, width: `${width}%` }}>
                    {vesselName(a.vesselId).replace('MV ', '')}
                  </button>
                );
              })}
              <span className="pointer-events-none absolute inset-y-0 border-l-2 border-critical" style={{ left: `${at(now)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="px-3 py-2 text-xs text-muted">Solid bars are occupied, dashed bars reserved, hatched rows under maintenance. The vertical red line is now.</p>
    </div>
  );
}
