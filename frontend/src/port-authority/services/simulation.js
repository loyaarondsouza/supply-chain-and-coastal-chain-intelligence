/** Stands in for AIS positions and terminal telemetry. Delete when the backend streams live data. */
import { HOUR } from '../utils/format.js';
import { pathLength, pointAlong } from '../utils/geo.js';
import { departVessel, dockVessel, markArrived, recordHandling, ValidationError } from './operations.js';
import { warehouseStock } from './selectors.js';

const attempt = (db, op, payload, now) => {
  try { return op(db, payload, now); } catch (err) { if (err instanceof ValidationError) return db; throw err; }
};

export function simulateTick(db, now = Date.now(), minutes = 10) {
  let next = {
    ...db,
    vessels: db.vessels.map((v) => {
      if (v.status !== 'incoming' && v.status !== 'departing') return v;
      const progress = Math.min(1, v.progress + (v.speed * (minutes / 60)) / pathLength(v.path));
      const fade = v.status === 'incoming' ? Math.min(1, (1 - progress) * 4) : 1;
      const base = pointAlong(v.path, progress);
      const offset = v.offset || [0, 0];
      const position = [base[0] + offset[0] * fade, base[1] + offset[1] * fade];
      const due = !v.history.length || now - Date.parse(v.history[v.history.length - 1].time) > 60e3;
      const history = due ? [...v.history, { time: new Date(now).toISOString(), lat: position[0], lng: position[1], speed: v.speed, event: 'Position report' }].slice(-30) : v.history;
      return { ...v, progress, position, history };
    }),
  };
  for (const v of next.vessels) {
    if (v.status === 'incoming' && v.progress >= 1) next = attempt(next, markArrived, { id: v.id }, now);
    else if (v.status === 'departing' && v.progress >= 1) next = { ...next, vessels: next.vessels.map((x) => (x.id === v.id ? { ...x, status: 'departed' } : x)) };
  }
  // berth occupancy: bring in waiting vessels whose slot is due, release overdue berths
  for (const a of next.assignments) {
    const v = next.vessels.find((x) => x.id === a.vesselId);
    if (!v) continue;
    if (a.status === 'scheduled' && v.status === 'waiting' && Date.parse(a.start) <= now + HOUR) next = attempt(next, dockVessel, { id: v.id }, now);
    const busy = next.cargo.some((c) => c.vesselId === v.id && ['Arrived', 'Unloading', 'Loading'].includes(c.status));
    if (a.status === 'active' && v.status === 'docked' && Date.parse(a.end) < now && !busy) next = attempt(next, departVessel, { id: v.id }, now);
  }
  // cargo handling progresses a step at a time
  for (const c of next.cargo) {
    if (c.status !== 'Unloading' && c.status !== 'Loading') continue;
    const unload = c.status === 'Unloading';
    const free = unload ? next.warehouses.find((w) => w.id === c.warehouseId).capacity - warehouseStock(next, c.warehouseId) : Infinity;
    const remaining = unload ? c.quantity - c.unloaded : c.unloaded - c.loaded;
    const step = Math.floor(Math.min(remaining, free, Math.max(1, Math.round(c.quantity * 0.01))));
    if (step > 0) next = attempt(next, recordHandling, { id: c.id, operation: unload ? 'unload' : 'load', quantity: step }, now);
  }
  return next;
}
