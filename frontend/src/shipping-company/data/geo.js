// Indian coastal spine, west to east. Ports match names in data/vessels.js.
export const spine = [
  { name: 'Kandla', pos: [23.0, 70.2], risk: 3, port: true },
  { name: 'Gulf of Khambhat approach', pos: [20.9, 71.6], risk: 4 },
  { name: 'Mumbai (JNPT)', pos: [18.95, 72.95], risk: 4, port: true },
  { name: 'Ratnagiri offshore', pos: [16.9, 73.0], risk: 3 },
  { name: 'Karwar offshore', pos: [14.8, 74.0], risk: 3 },
  { name: 'Mangaluru (New Mangalore)', pos: [12.92, 74.8], risk: 3, port: true },
  { name: 'Kochi', pos: [9.97, 76.25], risk: 3, port: true },
  { name: 'Cape Comorin', pos: [8.0, 77.5], risk: 5 },
  { name: 'Tuticorin offshore', pos: [8.8, 78.2], risk: 4 },
  { name: 'Pondicherry offshore', pos: [11.9, 79.9], risk: 6 },
  { name: 'Chennai', pos: [13.1, 80.3], risk: 6, port: true },
  { name: 'Machilipatnam offshore', pos: [16.0, 81.6], risk: 6 },
  { name: 'Visakhapatnam', pos: [17.7, 83.3], risk: 5, port: true }
]
export const portPos = Object.fromEntries(spine.filter(s => s.port).map(s => [s.name, s.pos]))
export const hash = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0)
export const nm = (a, b) => { const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2
  return 2 * 3440.065 * Math.asin(Math.sqrt(h)) }
export const pathLen = (p) => p.slice(1).reduce((s, x, i) => s + nm(p[i], x), 0)
export function pointAt(path, f) { let target = pathLen(path) * f
  for (let i = 1; i < path.length; i++) { const d = nm(path[i - 1], path[i])
    if (target <= d || i === path.length - 1) { const t = d ? Math.min(1, target / d) : 0, a = path[i - 1], b = path[i]
      return { pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heading: Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI + 360) % 360) } }
    target -= d }
  return { pos: path[0], heading: 0 } }
const variants = [
  { id: 'inshore', name: 'Inshore coastal', off: 0, dist: 1.0, speed: 10, cost: 1.0, risk: 1.0 },
  { id: 'offshore', name: 'Offshore direct', off: 0.6, dist: 0.95, speed: 13, cost: 1.12, risk: 1.35 },
  { id: 'sheltered', name: 'Sheltered lee route', off: -0.25, dist: 1.1, speed: 10, cost: 1.04, risk: 0.7 }
]
export const riskLabel = (r) => r < 3.5 ? 'Low' : r < 6 ? 'Moderate' : 'High'
export function buildRoutes(a, b) {
  const i = spine.findIndex(s => s.name === a), j = spine.findIndex(s => s.name === b)
  if (i < 0 || j < 0 || i === j) return []
  const seg = i < j ? spine.slice(i, j + 1) : spine.slice(j, i + 1).reverse()
  const base = pathLen(seg.map(s => s.pos)), avg = seg.reduce((s, x) => s + x.risk, 0) / seg.length
  return variants.map(v => {
    const pts = seg.map(s => s.port ? s : { ...s, pos: [s.pos[0], s.pos[1] + (s.pos[1] > 77.4 ? 1 : -1) * v.off] })
    const dist = Math.round(base * v.dist)
    return { id: v.id, name: v.name, pts, dist, hours: Math.round(dist / v.speed), cost: Math.round(dist * 165 * v.cost), risk: Math.min(10, Math.round(avg * v.risk * 10) / 10) } })
}
