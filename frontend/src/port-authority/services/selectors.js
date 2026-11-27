/** Read-only derivations from the database. No React, no storage. */
import { DAY, HOUR, avg, clamp, dayKey, sum } from '../utils/format.js';

export const byPort = (list, portId) => list.filter((x) => x.portId === portId);
export const isLive = (a) => a.status === 'scheduled' || a.status === 'active';
/** An overrunning active assignment still holds the berth. */
export const effectiveEnd = (a, now) => (a.status === 'active' ? Math.max(Date.parse(a.end), now) : Date.parse(a.end));

export function berthState(db, berth, now = Date.now()) {
  const live = db.assignments.filter((a) => a.berthId === berth.id && isLive(a)).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const current = live.find((a) => a.status === 'active');
  const next = live.find((a) => a.status === 'scheduled');
  const status = berth.maintenance ? 'maintenance' : current ? 'occupied' : next ? 'reserved' : 'available';
  const shown = current || next || null;
  return { status, assignment: shown, next, vessel: shown ? db.vessels.find((v) => v.id === shown.vesselId) : null, live };
}

export const warehouseStock = (db, id) => sum(db.lots.filter((l) => l.warehouseId === id), (l) => l.quantity);

export function warehouseSummaries(db, portId, now = Date.now()) {
  return byPort(db.warehouses, portId).map((w) => {
    const lots = db.lots.filter((l) => l.warehouseId === w.id && l.quantity > 0);
    const stock = sum(lots, (l) => l.quantity);
    const oldestDays = lots.length ? Math.max(...lots.map((l) => (now - Date.parse(l.since)) / DAY)) : 0;
    return { ...w, lots, stock, free: w.capacity - stock, utilization: (stock / w.capacity) * 100, oldestDays: Math.floor(oldestDays) };
  });
}

export const congestionLevel = (index) => (index >= 80 ? 'Critical' : index >= 60 ? 'High' : index >= 40 ? 'Moderate' : 'Low');
export const waitingHoursOf = (v, now = Date.now()) => (v.status === 'waiting' && v.arrivedAt ? (now - Date.parse(v.arrivedAt)) / HOUR : 0);

export function delayedCargo(db, portId, now = Date.now()) {
  return byPort(db.cargo, portId).filter((c) => c.status === 'On Hold' || (['Arrived', 'Unloading', 'Loading'].includes(c.status) && now - Date.parse(c.arrivedAt) > 24 * HOUR));
}

export function metrics(db, portId, now = Date.now()) {
  const vessels = byPort(db.vessels, portId);
  const berths = byPort(db.berths, portId).map((b) => ({ ...b, state: berthState(db, b, now) }));
  const count = (s) => vessels.filter((v) => v.status === s).length;
  const berthCount = (s) => berths.filter((b) => b.state.status === s).length;
  const usable = berths.length - berthCount('maintenance');
  const berthUtilization = usable ? (berthCount('occupied') / usable) * 100 : 0;
  const stores = warehouseSummaries(db, portId, now);
  const capacity = sum(stores, (w) => w.capacity);
  const warehouseUtilization = capacity ? (sum(stores, (w) => w.stock) / capacity) * 100 : 0;
  const waiting = vessels.filter((v) => v.status === 'waiting');
  const avgWaitingHours = avg(waiting, (v) => waitingHoursOf(v, now));
  const delays = delayedCargo(db, portId, now);
  const today = dayKey(now);
  const handledToday = sum(byPort(db.transactions, portId).filter((t) => dayKey(t.time) === today), (t) => t.quantity);
  const history = byPort(db.history, portId);
  const handled30 = sum(history.slice(-29), (h) => sum(Object.values(h.volumes))) + handledToday;
  const factors = [
    { label: 'Berth utilisation', value: berthUtilization, weight: 0.35 },
    { label: 'Vessels waiting', value: clamp(waiting.length * 25, 0, 100), weight: 0.25 },
    { label: 'Waiting time', value: clamp((avgWaitingHours / 36) * 100, 0, 100), weight: 0.15 },
    { label: 'Handling delays', value: clamp(delays.length * 20, 0, 100), weight: 0.1 },
    { label: 'Storage utilisation', value: warehouseUtilization, weight: 0.15 },
  ];
  const congestionIndex = Math.round(sum(factors, (f) => f.value * f.weight));
  return {
    totalVessels: vessels.length, incoming: count('incoming'), waiting: waiting.length, docked: count('docked'), departing: count('departing'),
    availableBerths: berthCount('available'), occupiedBerths: berthCount('occupied'), reservedBerths: berthCount('reserved'), maintenanceBerths: berthCount('maintenance'), totalBerths: berths.length,
    berthUtilization, warehouseUtilization, avgWaitingHours, delays, handledToday, handled30, factors, congestionIndex, congestion: congestionLevel(congestionIndex),
  };
}

/** Stored daily history plus a live row for today, so charts follow current operations. */
export function dailySeries(db, portId, now = Date.now()) {
  const m = metrics(db, portId, now);
  const today = dayKey(now);
  const tx = byPort(db.transactions, portId).filter((t) => dayKey(t.time) === today);
  const volumes = {};
  tx.forEach((t) => { volumes[t.category] = (volumes[t.category] || 0) + t.quantity; });
  const vessels = byPort(db.vessels, portId);
  return [
    ...byPort(db.history, portId),
    {
      portId, date: today, volumes, live: true,
      arrivals: vessels.filter((v) => v.arrivedAt && dayKey(v.arrivedAt) === today).length,
      departures: vessels.filter((v) => v.departedAt && dayKey(v.departedAt) === today).length,
      berthUtilization: Math.round(m.berthUtilization), waitingHours: Number(m.avgWaitingHours.toFixed(1)), turnaroundHours: null,
      congestionIndex: m.congestionIndex, warehouseUtilization: Math.round(m.warehouseUtilization), productivity: null, delayHours: null,
    },
  ];
}
