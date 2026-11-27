import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { EmptyState } from '../common/ui';

// columns: [{ key, label, render?(row), sortable?, sortValue?(row), searchable? }]
export default function DataTable({ columns, rows, filters, emptyTitle = 'Nothing here yet', emptyText, emptyAction, onRowClick, pageSize = 10 }) {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [page, setPage] = useState(0);
  // Keep the table search in sync when the global search navigates here with ?q=
  useEffect(() => { const p = params.get('q'); if (p !== null) { setQ(p); setPage(0); } }, [params]);

  const val = (c, r) => (c.sortValue ? c.sortValue(r) : r[c.key]);
  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    let out = term ? rows.filter((r) => columns.some((c) => String(c.searchValue ? c.searchValue(r) : val(c, r) ?? '').toLowerCase().includes(term))) : rows;
    if (sort.key) {
      const col = columns.find((c) => c.key === sort.key);
      out = [...out].sort((a, b) => {
        const x = val(col, a), y = val(col, b);
        const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
        return sort.dir === 'asc' ? r : -r;
      });
    }
    return out;
  }, [rows, q, sort, columns]);

  const pages = Math.max(1, Math.ceil(data.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const slice = data.slice(cur * pageSize, cur * pageSize + pageSize);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input className="input pl-9" placeholder="Search this table" aria-label="Search this table" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        </div>
        {filters}
      </div>
      {slice.length === 0 ? (
        <EmptyState title={rows.length ? 'No matches' : emptyTitle} text={rows.length ? 'Try a different search or clear the filters.' : emptyText} action={!rows.length && emptyAction} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="bg-surface2/60">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className="th" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sortable === false ? c.label : (
                      <button className="inline-flex items-center gap-1 hover:text-ink" onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                        {c.label}{sort.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {slice.map((r, i) => (
                <tr key={r.id ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined} className={onRowClick ? 'cursor-pointer hover:bg-surface2/50' : ''}>
                  {columns.map((c) => <td key={c.key} className="td">{c.render ? c.render(r) : r[c.key]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data.length > pageSize && (
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-sm text-muted">
          <span>{cur * pageSize + 1}–{Math.min(data.length, (cur + 1) * pageSize)} of {data.length}</span>
          <div className="flex gap-2">
            <button className="rounded-md border border-line px-2.5 py-1 disabled:opacity-40" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</button>
            <button className="rounded-md border border-line px-2.5 py-1 disabled:opacity-40" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
