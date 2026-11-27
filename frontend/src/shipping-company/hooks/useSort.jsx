import { useState } from 'react'
export default function useSort(rows, def, dir = 1) {
  const [s, setS] = useState({ key: def, dir })
  const sorted = [...rows].sort((a, b) => { const x = a[s.key], y = b[s.key]
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))) * s.dir })
  const th = (key, label) => <th key={key} className="p-3 font-medium" aria-sort={s.key === key ? (s.dir === 1 ? 'ascending' : 'descending') : 'none'}>
    <button className="inline-flex items-center gap-1" onClick={() => setS(p => ({ key, dir: p.key === key ? -p.dir : 1 }))}>{label}{s.key === key && (s.dir === 1 ? '▲' : '▼')}</button></th>
  return { sorted, th }
}
