import { buildRoutes } from '../data/geo'
// Predicts arrival from simulated voyage progress at 10 knots until live AIS data exists.
export function predictEta(v, progressMap = {}) {
  if (v.status !== 'In transit') return null
  const r = buildRoutes(v.from, v.to)[0]; if (!r) return null
  const f = progressMap[v.id] ?? 0.1
  const d = new Date(Date.now() + Math.round(r.dist * (1 - f) / 10) * 36e5)
  return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(0, 16).replace('T', ' ') }
}
