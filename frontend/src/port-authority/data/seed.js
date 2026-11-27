/** Deterministic mock database. Replace with API responses when the backend exists. */
import { MANAGED_PORTS, ROUTES, portById } from './ports.js';
import { CARGO_CATEGORIES, CARGO_OWNERS, COMPANIES } from './reference.js';
import { DAY, HOUR, dayKey } from '../utils/format.js';
import { pathLength, pointAlong } from '../utils/geo.js';
import { makeImo } from '../utils/validate.js';

export const SCHEMA_VERSION = 1;

function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = {
  mumbai: ['Arabian Pearl', 'Sahyadri Star', 'Colaba Spirit', 'Western Gannet', 'Elephanta', 'Monsoon Courier', 'Panvel Trader', 'Gharapuri', 'Uran Express', 'Kanhoji', 'Deccan Heron', 'Sindhu Vega'],
  kochi: ['Periyar Dawn', 'Malabar Tern', 'Vembanad', 'Backwater Pride', 'Cardamom Coast', 'Nilambur', 'Willingdon Star', 'Mattancherry', 'Alappuzha Express', 'Kerala Kite', 'Arabica Wind', 'Munnar Peak'],
  chennai: ['Coromandel Rose', 'Marina Venture', 'Adyar Spirit', 'Pallava Trader', 'Bay Sentinel', 'Mylapore', 'Kaveri Crest', 'Ennore Bridge', 'Chola Mariner', 'Pulicat Swift', 'Madras Dawn', 'Mahabali'],
  vizag: ['Dolphin Nose', 'Godavari Pride', 'Eastern Ghat', 'Simhachalam', 'Kalinga Wave', 'Rushikonda', 'Yarada Trader', 'Bheemili', 'Utkal Voyager', 'Krishna Delta', 'Araku Star', 'Waltair'],
};
const SPEC = {
  Container: { len: [190, 300], draft: [10, 13.5], dwt: [30000, 80000], category: 'Containers' },
  'Bulk Carrier': { len: [170, 230], draft: [10, 13], dwt: [35000, 75000], category: 'Dry Bulk' },
  Tanker: { len: [170, 245], draft: [10, 13.5], dwt: [37000, 90000], category: 'Liquid Bulk' },
  'General Cargo': { len: [110, 170], draft: [7, 9.5], dwt: [8000, 25000], category: 'Break Bulk' },
  'Ro-Ro': { len: [140, 190], draft: [7, 9], dwt: [10000, 22000], category: 'Vehicles' },
};
const TYPES = ['Container', 'Bulk Carrier', 'Tanker', 'General Cargo', 'Container', 'Ro-Ro', 'Container', 'Bulk Carrier', 'Tanker', 'General Cargo', 'Container', 'Bulk Carrier'];
// first six are alongside, then two departing, then four inbound (one waiting at anchorage)
const STATUSES = ['docked', 'docked', 'docked', 'docked', 'docked', 'docked', 'departing', 'departing', 'waiting', 'incoming', 'incoming', 'incoming'];
const BERTHS = [
  ['CB-1', 'Container', 90000, 320, 14.5], ['CB-2', 'Container', 80000, 310, 14], ['DB-1', 'Dry Bulk', 80000, 240, 14],
  ['DB-2', 'Dry Bulk', 75000, 230, 13.5], ['LB-1', 'Liquid Bulk', 95000, 260, 14.5], ['LB-2', 'Liquid Bulk', 60000, 220, 12.5],
  ['MP-1', 'Multipurpose', 40000, 210, 11], ['MP-2', 'Multipurpose', 35000, 200, 10], ['CB-3', 'Container', 85000, 305, 14], ['MP-3', 'Multipurpose', 80000, 300, 13.5],
];
// berth index for each of the six docked vessels, matched by type
const DOCK_AT = [0, 2, 4, 6, 8, 7];
const STORES = [
  ['CY-North', 'Container Yard', 90000, ['Containers'], 0.64],
  ['Bulk Yard A', 'Open Yard', 120000, ['Dry Bulk'], 0.71],
  ['Tank Farm 1', 'Tank Farm', 100000, ['Liquid Bulk'], 0.55],
  ['Transit Shed 3', 'Warehouse', 30000, ['Break Bulk'], 0.91],
  ['Auto Yard', 'Open Yard', 18000, ['Vehicles'], 0.42],
];
const BASE = { Containers: 11000, 'Dry Bulk': 9500, 'Liquid Bulk': 8000, 'Break Bulk': 2600, Vehicles: 1100 };

export function createSeed(now = Date.now()) {
  const db = { version: SCHEMA_VERSION, vessels: [], berths: [], assignments: [], cargo: [], warehouses: [], lots: [], transactions: [], history: [], weather: {}, activity: [], acknowledged: [], readNotifications: [] };
  const iso = (ms) => new Date(ms).toISOString();

  MANAGED_PORTS.forEach((port, p) => {
    const r = rng(1000 + p * 97);
    const between = ([a, b], dp = 0) => Number((a + r() * (b - a)).toFixed(dp));
    const routes = ROUTES.filter((x) => x.from === port.id || x.to === port.id);

    BERTHS.forEach(([number, type, capacity, maxLength, maxDraft], i) => {
      db.berths.push({ id: `${port.id}-b${i}`, portId: port.id, number, type, capacity, maxLength, maxDraft, maintenance: i === 5 });
    });

    NAMES[port.id].forEach((name, i) => {
      const type = TYPES[i];
      const s = SPEC[type];
      const status = STATUSES[i];
      const route = routes[i % routes.length];
      const other = route.from === port.id ? route.to : route.from;
      // path always runs in the direction of travel
      const toward = status === 'departing' ? other : port.id;
      const path = route.to === toward ? route.path : [...route.path].reverse();
      const progress = status === 'incoming' ? 0.35 + 0.18 * (i - 9) : status === 'departing' ? 0.12 + 0.2 * (i - 6) : 1;
      const speed = status === 'docked' ? 0 : status === 'waiting' ? 0.4 : between([11, 16], 1);
      let position = pointAlong(path, progress);
      if (status === 'docked') position = [port.lat + (i % 3) * 0.035 - 0.035, port.lng + (i % 2) * 0.04];
      if (status === 'waiting') position = [port.lat - 0.15, port.lng + (port.lng < 77 ? -0.25 : 0.25)];
      const offset = i === 11 ? [-0.4, port.lng < 77 ? -0.45 : 0.45] : [0, 0]; // off-track example
      position = [position[0] + offset[0], position[1] + offset[1]];
      const remaining = pathLength(path) * (1 - progress);
      const eta = status === 'incoming' ? now + (remaining / speed) * HOUR : status === 'departing' ? now + (remaining / speed) * HOUR : now - (6 + i * 3) * HOUR;
      const destination = status === 'departing' ? other : port.id;
      const length = between(s.len);
      const vessel = {
        id: `${port.id}-v${i}`, portId: port.id, name: `MV ${name}`, imo: makeImo(930000 + p * 100 + i * 7),
        company: COMPANIES[(i + p) % COMPANIES.length], type,
        length: i === 5 || i === 3 ? Math.min(length, 190) : length,
        draft: Math.min(between(s.draft, 1), i === 5 ? 9 : i === 3 ? 9.5 : 13.5),
        dwt: Math.min(between(s.dwt), i === 5 ? 22000 : i === 3 ? 25000 : 80000),
        status, speed, origin: status === 'departing' ? port.id : other, destination, routeId: route.id, path, progress, position, offset,
        eta: iso(eta), scheduledEta: iso(i === 10 ? eta - 7 * HOUR : eta),
        arrivedAt: ['docked', 'departing', 'waiting'].includes(status) ? iso(now - (5 + i * 2.5) * HOUR) : null,
        departedAt: status === 'departing' ? iso(now - 2 * HOUR) : null,
      };
      vessel.history = [4, 3, 2, 1, 0].map((k) => {
        const t = Math.max(0, progress - k * 0.05);
        const pt = k === 0 ? position : pointAlong(path, t);
        return { time: iso(now - k * 3 * HOUR), lat: pt[0], lng: pt[1], speed, event: k === 0 ? `Status: ${status}` : 'Position report' };
      });
      db.vessels.push(vessel);
    });

    DOCK_AT.forEach((b, i) => {
      db.assignments.push({ id: `${port.id}-a${i}`, portId: port.id, berthId: `${port.id}-b${b}`, vesselId: `${port.id}-v${i}`, start: iso(now - (4 + i * 2) * HOUR), end: iso(now + (8 + i * 5) * HOUR), status: 'active' });
    });
    // one reservation for an inbound vessel (v9 is a General Cargo vessel -> MP-3)
    db.assignments.push({ id: `${port.id}-a9`, portId: port.id, berthId: `${port.id}-b9`, vesselId: `${port.id}-v9`, start: db.vessels.find((v) => v.id === `${port.id}-v9`).eta, end: iso(new Date(db.vessels.find((v) => v.id === `${port.id}-v9`).eta).getTime() + 20 * HOUR), status: 'scheduled' });

    STORES.forEach(([name, kind, capacity, categories, fill], i) => {
      const id = `${port.id}-w${i}`;
      db.warehouses.push({ id, portId: port.id, name, kind, capacity, categories });
      const total = Math.round(capacity * (fill + (p % 2 ? -0.05 : 0.02)));
      [0.5, 0.3, 0.2].forEach((share, k) => {
        const quantity = Math.round(total * share);
        const since = iso(now - (k === 0 ? 24 + i : 3 + k * 5) * DAY);
        db.lots.push({ id: `${id}-l${k}`, portId: port.id, warehouseId: id, category: categories[0], quantity, since, cargoId: null });
        db.transactions.push({ id: `${id}-t${k}`, portId: port.id, warehouseId: id, category: categories[0], type: 'in', quantity, time: since, reference: `GRN-${1000 + p * 100 + i * 10 + k}` });
      });
    });

    const plan = [
      [0, 'Unloading', 0.45, 0], [1, 'Unloading', 0.6, 0], [2, 'Stored', 1, 0], [3, 'Loading', 1, 0.35], [4, 'Arrived', 0, 0],
      [8, 'Expected', 0, 0], [9, 'Expected', 0, 0], [10, 'Expected', 0, 0], [5, 'On Hold', 0.2, 0], [6, 'Completed', 1, 1],
    ];
    plan.forEach(([v, status, u, l], i) => {
      const vessel = db.vessels.find((x) => x.id === `${port.id}-v${v}`);
      const category = SPEC[vessel.type].category;
      const quantity = Math.round((category === 'Vehicles' ? 2500 : 4000) + r() * (category === 'Vehicles' ? 1500 : 9000));
      const arrived = status === 'Expected' ? null : iso(now - (6 + i * 4) * HOUR);
      const store = db.warehouses.find((w) => w.portId === port.id && w.categories.includes(category));
      db.cargo.push({
        id: `${port.id}-c${i}`, portId: port.id, ref: `${port.code}-CG-${2400 + i}`, category, quantity,
        owner: CARGO_OWNERS[(i + p) % CARGO_OWNERS.length], origin: portById(vessel.origin).name, destination: portById(vessel.destination).name,
        vesselId: vessel.id, warehouseId: store.id, status, previousStatus: status === 'On Hold' ? 'Unloading' : null,
        unloaded: Math.round(quantity * u), loaded: Math.round(quantity * l),
        expectedAt: status === 'Expected' ? vessel.eta : arrived, arrivedAt: arrived,
        history: [
          { time: iso(now - (30 + i) * HOUR), event: 'Cargo registered' },
          ...(arrived ? [{ time: arrived, event: 'Arrival recorded' }] : []),
          ...(u ? [{ time: iso(now - (2 + i) * HOUR), event: `Unloaded ${Math.round(quantity * u)} t to date` }] : []),
          ...(l ? [{ time: iso(now - HOUR), event: `Loaded ${Math.round(quantity * l)} t to date` }] : []),
        ],
      });
    });

    // stock held for registered consignments is carved out of the oldest general lot
    db.cargo.filter((c) => c.portId === port.id && c.unloaded > c.loaded).forEach((c) => {
      const held = c.unloaded - c.loaded;
      const base = db.lots.find((l) => l.id === `${c.warehouseId}-l0`);
      base.quantity = Math.max(0, base.quantity - held);
      db.lots.push({ id: `${c.id}-lot`, portId: port.id, warehouseId: c.warehouseId, category: c.category, quantity: held, since: c.arrivedAt, cargoId: c.id });
    });

    for (let d = 420; d >= 1; d--) {
      const date = new Date(now - d * DAY);
      const weekday = [0.72, 1.05, 1.1, 1.08, 1.06, 1.12, 0.87][date.getDay()];
      const season = 1 + 0.12 * Math.sin((2 * Math.PI * date.getMonth()) / 12);
      const scale = (port.handlingCapacity / 42000) * (1 + (420 - d) * 0.00025);
      const volumes = Object.fromEntries(CARGO_CATEGORIES.map((c) => [c, Math.round(BASE[c] * weekday * season * scale * (0.9 + r() * 0.2))]));
      const berthUtil = Math.round(52 + weekday * 18 + r() * 14);
      const waitingHours = Number((2 + (berthUtil - 60) * 0.22 + r() * 3).toFixed(1));
      db.history.push({
        portId: port.id, date: dayKey(date), volumes, arrivals: Math.round(3 + weekday * 2 + r() * 2), departures: Math.round(3 + weekday * 2 + r() * 2),
        berthUtilization: berthUtil, waitingHours: Math.max(0.5, waitingHours), turnaroundHours: Number((28 + waitingHours * 1.4 + r() * 6).toFixed(1)),
        congestionIndex: Math.round(Math.min(95, Math.max(10, berthUtil * 0.7 + waitingHours * 1.5 - 6))),
        warehouseUtilization: Math.round(58 + 10 * season - 10 + r() * 8), productivity: Math.round(780 + r() * 220), delayHours: Number((r() * 6).toFixed(1)),
      });
    }

    db.weather[port.id] = {
      condition: ['Moderate rain', 'Heavy rain', 'Overcast', 'Partly cloudy'][p], windKn: [19, 29, 17, 12][p], gustKn: [26, 41, 23, 18][p], windDir: ['SW', 'W', 'NE', 'E'][p],
      rainMm: [12, 48, 3, 0][p], waveM: [1.8, 3.1, 1.4, 0.9][p], visibilityKm: [6, 3, 9, 10][p], tempC: [29, 27, 28, 30][p], observedAt: iso(now),
      warnings: p === 1 ? ['Squally weather: small craft advised to remain in harbour'] : p === 0 ? ['Moderate swell expected at the outer anchorage'] : [],
      forecast: [1, 2, 3, 4, 5].map((k) => ({ date: dayKey(now + k * DAY), windKn: Math.round(10 + r() * 22), rainMm: Math.round(r() * 35), waveM: Number((0.8 + r() * 2.2).toFixed(1)) })),
    };

    db.activity.push(
      { id: `${port.id}-e1`, portId: port.id, kind: 'vessel', time: iso(now - 40 * 60e3), message: `MV ${NAMES[port.id][6]} cleared the berth and departed` },
      { id: `${port.id}-e2`, portId: port.id, kind: 'vessel', time: iso(now - 2 * HOUR), message: `MV ${NAMES[port.id][8]} arrived at the anchorage` },
      { id: `${port.id}-e3`, portId: port.id, kind: 'cargo', time: iso(now - 3 * HOUR), message: `${port.code}-CG-2400 unloading in progress` },
      { id: `${port.id}-e4`, portId: port.id, kind: 'cargo', time: iso(now - 5 * HOUR), message: `${port.code}-CG-2402 moved into storage` },
    );
  });
  return db;
}
