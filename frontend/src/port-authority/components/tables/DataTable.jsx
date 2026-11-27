import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState, IconButton } from '../common/ui.jsx';

/** columns: { key, label, render?, sort?: row => value, numeric? } */
export default function DataTable({ columns, rows, onRowClick, rowLabel, pageSize = 10, caption, empty = 'No records match', emptyHint = 'Change the search or filters.' }) {
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const valueOf = (row, c) => (c.sort ? c.sort(row) : row[c.key]);
  const column = sort && columns.find((c) => c.key === sort.key);
  const sorted = column
    ? [...rows].sort((a, b) => {
        const x = valueOf(a, column), y = valueOf(b, column);
        return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
      })
    : rows;
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const shown = sorted.slice(current * pageSize, (current + 1) * pageSize);

  if (!rows.length) return <EmptyState title={empty} hint={emptyHint} />;
  return (
    <div>
      <div className="relative overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-surface-2">
              {columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined} className={`px-3 py-2 font-semibold whitespace-nowrap ${c.numeric ? 'text-right' : ''}`}>
                  {c.label ? (
                    <button type="button" className="inline-flex items-center gap-1" onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key ? -s.dir : 1 }))}>
                      {c.label}
                      {sort?.key === c.key && (sort.dir > 0 ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}
                    </button>
                  ) : <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.id || row.date || row.name} className={`border-b border-line last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-surface-2' : ''}`} onClick={onRowClick ? () => onRowClick(row) : undefined}>
                {columns.map((c, i) => {
                  const content = c.render ? c.render(row) : row[c.key] ?? '—';
                  return (
                    <td key={c.key} className={`px-3 py-2 align-middle ${c.numeric ? 'text-right' : ''}`} onClick={c.label ? undefined : (e) => e.stopPropagation()}>
                      {i === 0 && onRowClick ? (
                        <button type="button" className="text-left font-semibold text-accent hover:underline" aria-label={rowLabel?.(row)} onClick={(e) => { e.stopPropagation(); onRowClick(row); }}>{content}</button>
                      ) : content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t border-line px-3 py-1.5 text-muted">
          <span>{current * pageSize + 1}–{current * pageSize + shown.length} of {sorted.length}</span>
          <IconButton label="Previous page" icon={ChevronLeft} disabled={current === 0} onClick={() => setPage(current - 1)} />
          <IconButton label="Next page" icon={ChevronRight} disabled={current === pages - 1} onClick={() => setPage(current + 1)} />
        </div>
      )}
    </div>
  );
}
