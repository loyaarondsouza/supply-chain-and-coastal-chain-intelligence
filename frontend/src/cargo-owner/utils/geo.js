const R_NM = 3440.065;
const rad = (d) => (d * Math.PI) / 180;
export function haversineNm([la1, lo1], [la2, lo2]) {
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 2 * R_NM * Math.asin(Math.sqrt(a));
}
export const routeLengthNm = (route) => route.slice(1).reduce((s, p, i) => s + haversineNm(route[i], p), 0);

// Position along a polyline for progress 0-100.
export function pointAt(route, progress) {
  const total = routeLengthNm(route);
  let target = (Math.min(100, Math.max(0, progress)) / 100) * total;
  for (let i = 1; i < route.length; i++) {
    const seg = haversineNm(route[i - 1], route[i]);
    if (target <= seg || i === route.length - 1) {
      const t = seg === 0 ? 0 : Math.min(1, target / seg);
      return [route[i - 1][0] + (route[i][0] - route[i - 1][0]) * t, route[i - 1][1] + (route[i][1] - route[i - 1][1]) * t];
    }
    target -= seg;
  }
  return route[route.length - 1];
}
export function travelled(route, progress) {
  const total = routeLengthNm(route);
  let target = (progress / 100) * total;
  const out = [route[0]];
  for (let i = 1; i < route.length; i++) {
    const seg = haversineNm(route[i - 1], route[i]);
    if (target >= seg) { out.push(route[i]); target -= seg; } else break;
  }
  out.push(pointAt(route, progress));
  return out;
}

// Simulated planned route: offshore waypoints, via the southern tip for cross-coast lanes.
export function buildRoute(a, b) {
  const pa = [a.lat, a.lng], pb = [b.lat, b.lng];
  const mid = (t, side) => [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t + (side === 'W' ? -0.45 : 0.45) * Math.sin(Math.PI * t)];
  if (a.coast === b.coast) return [pa, mid(0.25, a.coast), mid(0.5, a.coast), mid(0.75, a.coast), pb];
  const west = a.coast === 'W' ? pa : pb, east = a.coast === 'W' ? pb : pa;
  const path = [west, [8.3, 76.3], [7.6, 77.5], [8.4, 78.6], east];
  return a.coast === 'W' ? path : [...path].reverse();
}
