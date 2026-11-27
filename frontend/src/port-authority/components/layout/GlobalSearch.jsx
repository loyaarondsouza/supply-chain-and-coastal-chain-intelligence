
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

import { usePortData } from '../../hooks/usePortData.js';

export default function GlobalSearch() {
  const { activeVessels, cargo, berths, warehouses } = usePortData();

  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);

  const navigate = useNavigate();
  const q = query.trim().toLowerCase();

  const results = q
    ? [
        ...activeVessels.map((v) => ({
          id: v.id,
          kind: 'Vessel',
          title: v.name,
          sub: `IMO ${v.imo}, ${v.company}`,
          to: 'vessels',
        })),

        ...cargo.map((c) => ({
          id: c.id,
          kind: 'Cargo',
          title: c.ref,
          sub: `${c.category}, ${c.owner}`,
          to: 'cargo',
        })),

        ...berths.map((b) => ({
          id: b.id,
          kind: 'Berth',
          title: `Berth ${b.number}`,
          sub: b.type,
          to: 'berths',
        })),

        ...warehouses.map((w) => ({
          id: w.id,
          kind: 'Storage',
          title: w.name,
          sub: w.kind,
          to: 'inventory',
        })),
      ]
        .filter((r) =>
          `${r.title} ${r.sub}`.toLowerCase().includes(q)
        )
        .slice(0, 8)
    : [];

  const go = (r) => {
    setQuery('');
    setIndex(0);

    navigate(
      `${r.to}?id=${encodeURIComponent(r.id)}`
    );
  };

  const handleKeyDown = (e) => {
    if (results.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setIndex((i) => Math.min(i + 1, results.length - 1));
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setIndex((i) => Math.max(i - 1, 0));
      }

      if (e.key === 'Enter' && results[index]) {
        e.preventDefault();
        go(results[index]);
      }
    }

    if (e.key === 'Escape') {
      setQuery('');
      setIndex(0);
    }
  };

  return (
    <div className="relative">
      <Search
        size={15}
        className="absolute top-1/2 left-2 -translate-y-1/2 text-muted"
        aria-hidden
      />

      <input
        type="search"
        role="combobox"
        aria-expanded={Boolean(q)}
        aria-controls="search-results"
        aria-activedescendant={
          results[index]
            ? `sr-${results[index].kind}-${results[index].id}`
            : undefined
        }
        aria-label="Search vessels, cargo, berths and storage"
        placeholder="Search vessels, cargo, berths"
        className="field !pl-7"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />

      {q && (
        <ul
          id="search-results"
          role="listbox"
          className="absolute z-[1000] mt-1 w-full rounded-md border border-line bg-surface shadow-lg"
        >
          {!results.length && (
            <li className="px-3 py-2 text-muted">
              No matches at this port
            </li>
          )}

          {results.map((r, i) => (
            <li
              key={`${r.kind}-${r.id}`}
              id={`sr-${r.kind}-${r.id}`}
              role="option"
              aria-selected={i === index}
              className={`cursor-pointer px-3 py-1.5 ${
                i === index ? 'bg-surface-2' : ''
              }`}
              onMouseEnter={() => setIndex(i)}
              onMouseDown={() => go(r)}
            >
              <span className="font-semibold">
                {r.title}
              </span>

              {' '}

              <span className="text-xs text-muted">
                {r.kind}: {r.sub}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
