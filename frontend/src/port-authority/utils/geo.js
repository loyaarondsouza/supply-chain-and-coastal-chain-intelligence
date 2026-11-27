const R = 3440.065; // Earth radius in nautical miles
const rad = (d) => (d * Math.PI) / 180;
export function distanceNm([la1, lo1], [la2, lo2]) {
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
export const pathLength = (path) => path.slice(1).reduce((s, p, i) => s + distanceNm(path[i], p), 0);

/** Point at fraction t (0..1) of a polyline. */
export function pointAlong(path, t) {
  let left = Math.max(0, Math.min(1, t)) * pathLength(path);
  for (let i = 1; i < path.length; i++) {
    const seg = distanceNm(path[i - 1], path[i]);
    if (left <= seg && seg > 0) {
      const f = left / seg;
      return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * f, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * f];
    }
    left -= seg;
  }
  return path[path.length - 1];
}

/** Shortest distance (nm) from a point to a polyline, using a local flat projection. */
export function offTrackNm(point, path) {
  const k = Math.cos(rad(point[0]));
  const xy = ([la, lo]) => [(lo - point[1]) * 60 * k, (la - point[0]) * 60];
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = xy(path[i - 1]);
    const [bx, by] = xy(path[i]);
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
