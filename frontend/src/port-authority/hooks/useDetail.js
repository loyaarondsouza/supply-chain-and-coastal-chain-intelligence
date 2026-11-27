import { useSearchParams } from 'react-router-dom';

/** Keeps the open detail panel in the URL (?id=), so search results can link to it. */
export function useDetail() {
  const [params, setParams] = useSearchParams();
  const set = (id) => setParams((p) => { const n = new URLSearchParams(p); if (id) n.set('id', id); else n.delete('id'); return n; }, { replace: true });
  return [params.get('id'), set];
}
