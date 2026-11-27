/**
 * Domain rules. Every function is pure: (db, payload, now) => new db.
 * Invalid input throws ValidationError. A FastAPI backend should enforce the same rules.
 */
import { BERTH_COMPATIBILITY, BERTH_TYPES, CARGO_CATEGORIES, CARGO_TRANSITIONS, STORAGE_KINDS, VESSEL_TYPES } from '../data/reference.js';
import { ROUTES, portById } from '../data/ports.js';
import { HOUR, dateTime, num, uid } from '../utils/format.js';
import { pathLength, pointAlong } from '../utils/geo.js';
import { isValidImo } from '../utils/validate.js';
import { effectiveEnd, isLive, warehouseStock } from './selectors.js';

export class ValidationError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.name = 'ValidationError';
    this.fields = fields;
  }
}
const fail = (message, fields) => { throw new ValidationError(message, fields); };
const check = (errors) => { if (Object.keys(errors).length) fail('Check the highlighted fields.', errors); };
const text = (e, data, key, label) => { if (!String(data[key] ?? '').trim()) e[key] = `Enter ${label}.`; };
const positive = (e, data, key, label) => { if (!(Number(data[key]) > 0)) e[key] = `Enter ${label} greater than 0.`; };
const oneOf = (e, data, key, list, label) => { if (!list.includes(data[key])) e[key] = `Select ${label}.`; };

const replace = (list, id, patch) => list.map((x) => (x.id === id ? { ...x, ...patch } : x));
const find = (list, id, what) => list.find((x) => x.id === id) || fail(`That ${what} no longer exists.`);
const log = (db, portId, kind, message, now) => ({ ...db, activity: [{ id: uid('e'), portId, kind, message, time: new Date(now).toISOString() }, ...db.activity].slice(0, 200) });
const track = (v, event, now) => [...v.history, { time: new Date(now).toISOString(), lat: v.position[0], lng: v.position[1], speed: v.speed, event }].slice(-30);

/* ---------- routes ---------- */
export const connectedPorts = (portId) => ROUTES.filter((r) => r.from === portId || r.to === portId).map((r) => (r.from === portId ? r.to : r.from));
export function routeBetween(from, to) {
  const r = ROUTES.find((x) => (x.from === from && x.to === to) || (x.from === to && x.to === from));
  if (!r) return null;
  return { id: r.id, path: r.from === from ? r.path : [...r.path].reverse() };
}

/* ---------- vessels ---------- */
export function addVessel(db, data, now = Date.now()) {
  const e = {};
  text(e, data, 'name', 'the vessel name');
  text(e, data, 'company', 'the shipping company');
  oneOf(e, data, 'type', VESSEL_TYPES, 'a vessel type');
  oneOf(e, data, 'origin', connectedPorts(data.portId), 'an origin port');
  positive(e, data, 'length', 'a length');
  positive(e, data, 'draft', 'a draft');
  positive(e, data, 'dwt', 'a deadweight');
  positive(e, data, 'speed', 'a speed');
  const imo = String(data.imo ?? '').trim().replace(/^IMO\s*/i, '');
  if (!isValidImo(imo)) e.imo = 'Enter a 7-digit IMO number with a valid check digit.';
  else if (db.vessels.some((v) => v.imo === imo && v.portId === data.portId && v.status !== 'departed')) e.imo = 'A vessel with this IMO number is already registered.';
  if (!data.eta || !(Date.parse(data.eta) > now)) e.eta = 'Choose an ETA in the future.';
  check(e);
  const route = routeBetween(data.origin, data.portId);
  const eta = new Date(data.eta).toISOString();
  const vessel = {
    id: uid('v'), portId: data.portId, name: data.name.trim(), imo, company: data.company.trim(), type: data.type,
    length: Number(data.length), draft: Number(data.draft), dwt: Number(data.dwt), speed: Number(data.speed), status: 'incoming',
    origin: data.origin, destination: data.portId, routeId: route.id, path: route.path, progress: 0, position: route.path[0], offset: [0, 0],
    eta, scheduledEta: eta, arrivedAt: null, departedAt: null, history: [],
  };
  vessel.history = track(vessel, 'Voyage registered', now);
  return log({ ...db, vessels: [...db.vessels, vessel] }, data.portId, 'vessel', `${vessel.name} registered, ETA ${dateTime(eta)}`, now);
}

export function deleteVessel(db, { id }, now = Date.now()) {
  const v = find(db.vessels, id, 'vessel');
  if (db.assignments.some((a) => a.vesselId === id && isLive(a))) fail('Cancel or complete the berth assignment first.');
  if (db.cargo.some((c) => c.vesselId === id && c.status !== 'Completed')) fail('This vessel still has open cargo records.');
  return log({ ...db, vessels: db.vessels.filter((x) => x.id !== id) }, v.portId, 'vessel', `${v.name} removed from the register`, now);
}

export function markArrived(db, { id }, now = Date.now()) {
  const v = find(db.vessels, id, 'vessel');
  if (v.status !== 'incoming') fail('Only incoming vessels can be marked as arrived.');
  const port = portById(v.portId);
  const position = [port.lat - 0.15, port.lng + (port.lng < 77 ? -0.25 : 0.25)];
  const next = { ...v, status: 'waiting', progress: 1, speed: 0.4, position, offset: [0, 0], arrivedAt: new Date(now).toISOString(), eta: new Date(now).toISOString() };
  next.history = track(next, 'Arrived at anchorage', now);
  return log({ ...db, vessels: replace(db.vessels, id, next) }, v.portId, 'vessel', `${v.name} arrived at the anchorage`, now);
}

export function dockVessel(db, { id }, now = Date.now()) {
  const v = find(db.vessels, id, 'vessel');
  if (v.status !== 'waiting') fail('The vessel must be waiting at the anchorage before berthing.');
  const a = db.assignments.find((x) => x.vesselId === id && x.status === 'scheduled') || fail('Assign a berth to this vessel first.');
  const berth = find(db.berths, a.berthId, 'berth');
  if (berth.maintenance) fail(`Berth ${berth.number} is under maintenance.`);
  if (db.assignments.some((x) => x.berthId === berth.id && x.status === 'active')) fail(`Berth ${berth.number} is still occupied.`);
  const duration = Date.parse(a.end) - Date.parse(a.start);
  const end = now + duration;
  const clash = db.assignments.find((x) => x.id !== a.id && x.berthId === berth.id && isLive(x) && now < Date.parse(x.end) && end > Date.parse(x.start));
  if (clash) fail(`Berthing now would overlap the reservation starting ${dateTime(clash.start)}.`);
  const port = portById(v.portId);
  const next = { ...v, status: 'docked', speed: 0, position: [port.lat, port.lng], eta: new Date(now).toISOString() };
  next.history = track(next, `Berthed at ${berth.number}`, now);
  const assignments = replace(db.assignments, a.id, { status: 'active', start: new Date(now).toISOString(), end: new Date(end).toISOString() });
  return log({ ...db, assignments, vessels: replace(db.vessels, id, next) }, v.portId, 'vessel', `${v.name} berthed at ${berth.number}`, now);
}

export function departVessel(db, { id, destination }, now = Date.now()) {
  const v = find(db.vessels, id, 'vessel');
  if (!['docked', 'waiting'].includes(v.status)) fail('Only vessels in port can depart.');
  const to = destination || v.origin;
  const route = routeBetween(v.portId, to) || fail('Select a destination connected to this port.', { destination: 'Select a destination.' });
  const next = { ...v, status: 'departing', speed: 12, progress: 0.01, path: route.path, routeId: route.id, position: pointAlong(route.path, 0.01), offset: [0, 0], origin: v.portId, destination: to, departedAt: new Date(now).toISOString() };
  const eta = new Date(now + (pathLength(route.path) / 12) * HOUR).toISOString();
  next.eta = eta;
  next.scheduledEta = eta;
  next.history = track(next, `Departed for ${portById(to).name}`, now);
  const assignments = db.assignments.map((a) => (a.vesselId !== id || !isLive(a) ? a : a.status === 'active' ? { ...a, status: 'completed', end: new Date(now).toISOString() } : { ...a, status: 'cancelled' }));
  return log({ ...db, assignments, vessels: replace(db.vessels, id, next) }, v.portId, 'vessel', `${v.name} departed for ${portById(to).name}`, now);
}

/* ---------- berths ---------- */
export function compatibilityIssues(berth, vessel) {
  const issues = [];
  if (berth.maintenance) issues.push(`Berth ${berth.number} is under maintenance.`);
  if (!BERTH_COMPATIBILITY[berth.type].includes(vessel.type)) issues.push(`${berth.type} berths do not handle ${vessel.type} vessels.`);
  if (vessel.length > berth.maxLength) issues.push(`Length ${vessel.length} m exceeds the ${berth.maxLength} m limit.`);
  if (vessel.draft > berth.maxDraft) issues.push(`Draft ${vessel.draft} m exceeds the ${berth.maxDraft} m limit.`);
  if (vessel.dwt > berth.capacity) issues.push(`Deadweight ${num(vessel.dwt)} t exceeds berth capacity of ${num(berth.capacity)} t.`);
  return issues;
}

export function saveBerth(db, data, now = Date.now()) {
  const e = {};
  text(e, data, 'number', 'a berth number');
  oneOf(e, data, 'type', BERTH_TYPES, 'a berth type');
  positive(e, data, 'capacity', 'a capacity');
  positive(e, data, 'maxLength', 'a maximum length');
  positive(e, data, 'maxDraft', 'a maximum draft');
  const number = String(data.number ?? '').trim().toUpperCase();
  if (db.berths.some((b) => b.portId === data.portId && b.id !== data.id && b.number === number)) e.number = 'This berth number is already in use.';
  check(e);
  const berth = { id: data.id || uid('b'), portId: data.portId, number, type: data.type, capacity: Number(data.capacity), maxLength: Number(data.maxLength), maxDraft: Number(data.maxDraft), maintenance: Boolean(data.maintenance) };
  const live = db.assignments.filter((a) => a.berthId === berth.id && isLive(a));
  for (const a of live) {
    const issues = compatibilityIssues(berth, find(db.vessels, a.vesselId, 'vessel'));
    if (issues.length) fail(`This change conflicts with a current assignment. ${issues[0]}`);
  }
  const berths = data.id ? replace(db.berths, data.id, berth) : [...db.berths, berth];
  return log({ ...db, berths }, berth.portId, 'berth', `Berth ${number} ${data.id ? 'updated' : 'added'}`, now);
}

export function deleteBerth(db, { id }, now = Date.now()) {
  const b = find(db.berths, id, 'berth');
  if (db.assignments.some((a) => a.berthId === id && isLive(a))) fail('Cancel or complete this berth’s assignments first.');
  return log({ ...db, berths: db.berths.filter((x) => x.id !== id) }, b.portId, 'berth', `Berth ${b.number} removed`, now);
}

/** Create a reservation, or change one when data.id is given. */
export function saveAssignment(db, data, now = Date.now()) {
  const existing = data.id ? find(db.assignments, data.id, 'assignment') : null;
  const e = {};
  const vessel = db.vessels.find((v) => v.id === data.vesselId);
  const berth = db.berths.find((b) => b.id === data.berthId);
  if (!vessel) e.vesselId = 'Select a vessel.';
  if (!berth) e.berthId = 'Select a berth.';
  const active = existing?.status === 'active';
  const start = active ? Date.parse(existing.start) : Date.parse(data.start);
  const end = Date.parse(data.end);
  if (!start) e.start = 'Choose the expected arrival time.';
  else if (!existing && start < now - HOUR) e.start = 'Arrival cannot be in the past.';
  if (!end) e.end = 'Choose the expected departure time.';
  else if (start && end <= start) e.end = 'Departure must be after arrival.';
  else if (end <= now) e.end = 'Departure must be in the future.';
  check(e);
  if (!existing && !['incoming', 'waiting'].includes(vessel.status)) fail('Only incoming or waiting vessels can be assigned a berth.');
  if (berth.portId !== vessel.portId) fail('The berth and vessel belong to different ports.');
  const issues = compatibilityIssues(berth, vessel);
  if (issues.length) fail(issues.join(' '), { berthId: issues[0] });
  const overlaps = (a) => a.id !== data.id && isLive(a) && start < effectiveEnd(a, now) && end > Date.parse(a.start);
  const berthClash = db.assignments.find((a) => a.berthId === berth.id && overlaps(a));
  if (berthClash) fail(`Berth ${berth.number} is already booked from ${dateTime(berthClash.start)} to ${dateTime(berthClash.end)}.`, { start: 'Overlaps another booking.' });
  if (active && db.assignments.some((a) => a.id !== data.id && a.berthId === berth.id && a.status === 'active')) fail(`Berth ${berth.number} is occupied.`);
  if (db.assignments.some((a) => a.vesselId === vessel.id && a.id !== data.id && isLive(a))) fail(`${vessel.name} already has a berth assignment. Change that one instead.`, { vesselId: 'Already assigned.' });
  const record = { id: data.id || uid('a'), portId: berth.portId, berthId: berth.id, vesselId: vessel.id, start: new Date(start).toISOString(), end: new Date(end).toISOString(), status: existing?.status || 'scheduled' };
  const assignments = existing ? replace(db.assignments, existing.id, record) : [...db.assignments, record];
  return log({ ...db, assignments }, berth.portId, 'berth', `${vessel.name} ${existing ? 'assignment changed to' : 'assigned to'} berth ${berth.number}`, now);
}

export function cancelAssignment(db, { id }, now = Date.now()) {
  const a = find(db.assignments, id, 'assignment');
  if (a.status !== 'scheduled') fail('Only reservations can be cancelled. Record departure to release an occupied berth.');
  const v = find(db.vessels, a.vesselId, 'vessel');
  return log({ ...db, assignments: replace(db.assignments, id, { status: 'cancelled' }) }, a.portId, 'berth', `Berth reservation for ${v.name} cancelled`, now);
}

/* ---------- cargo ---------- */
export function registerCargo(db, data, now = Date.now()) {
  const e = {};
  oneOf(e, data, 'category', CARGO_CATEGORIES, 'a category');
  positive(e, data, 'quantity', 'a quantity');
  text(e, data, 'owner', 'the cargo owner');
  text(e, data, 'origin', 'the origin');
  text(e, data, 'destination', 'the destination');
  if (!db.vessels.some((v) => v.id === data.vesselId && v.portId === data.portId)) e.vesselId = 'Select the carrying vessel.';
  const store = db.warehouses.find((w) => w.id === data.warehouseId && w.portId === data.portId);
  if (!store) e.warehouseId = 'Select a storage area.';
  else if (!store.categories.includes(data.category)) e.warehouseId = `${store.name} does not accept ${data.category || 'this category'}.`;
  if (!Date.parse(data.expectedAt)) e.expectedAt = 'Choose the expected arrival time.';
  check(e);
  const ref = `${portById(data.portId).code}-CG-${2400 + db.cargo.filter((c) => c.portId === data.portId).length}-${now.toString(36).slice(-3).toUpperCase()}`;
  const record = {
    id: uid('c'), portId: data.portId, ref, category: data.category, quantity: Number(data.quantity), owner: data.owner.trim(), origin: data.origin.trim(), destination: data.destination.trim(),
    vesselId: data.vesselId, warehouseId: data.warehouseId, status: 'Expected', previousStatus: null, unloaded: 0, loaded: 0,
    expectedAt: new Date(data.expectedAt).toISOString(), arrivedAt: null, history: [{ time: new Date(now).toISOString(), event: 'Cargo registered' }],
  };
  return log({ ...db, cargo: [...db.cargo, record] }, data.portId, 'cargo', `${ref} registered (${num(record.quantity)} t ${record.category})`, now);
}

export function deleteCargo(db, { id }, now = Date.now()) {
  const c = find(db.cargo, id, 'cargo record');
  if (c.unloaded > 0 || c.arrivedAt) fail('Only cargo that has not arrived can be deleted.');
  return log({ ...db, cargo: db.cargo.filter((x) => x.id !== id) }, c.portId, 'cargo', `${c.ref} deleted`, now);
}

export function setCargoStatus(db, { id, status, note }, now = Date.now()) {
  const c = find(db.cargo, id, 'cargo record');
  const allowed = c.status === 'On Hold' ? [c.previousStatus || 'Expected'] : CARGO_TRANSITIONS[c.status];
  if (!allowed.includes(status)) fail(`Cargo cannot move from ${c.status} to ${status}.`, { status: 'Choose an allowed status.' });
  const time = new Date(now).toISOString();
  const patch = {
    status, previousStatus: status === 'On Hold' ? c.status : null,
    arrivedAt: status === 'Arrived' && !c.arrivedAt ? time : c.arrivedAt,
    history: [...c.history, { time, event: `${status === 'Arrived' ? 'Arrival recorded' : `Status changed to ${status}`}${note ? `: ${note}` : ''}` }],
  };
  return log({ ...db, cargo: replace(db.cargo, id, patch) }, c.portId, 'cargo', `${c.ref} is now ${status}`, now);
}

const transaction = (store, category, type, quantity, reference, now) => ({ id: uid('t'), portId: store.portId, warehouseId: store.id, category, type, quantity, reference, time: new Date(now).toISOString() });

/** Remove stock oldest-first from the lots matching `match`. */
function drawDown(lots, match, quantity) {
  let left = quantity;
  const order = lots.filter(match).sort((a, b) => Date.parse(a.since) - Date.parse(b.since));
  const taken = new Map();
  for (const lot of order) {
    const t = Math.min(left, lot.quantity);
    taken.set(lot.id, t);
    left -= t;
    if (!left) break;
  }
  return lots.map((l) => (taken.has(l.id) ? { ...l, quantity: l.quantity - taken.get(l.id) } : l)).filter((l) => l.quantity > 0);
}

export function recordHandling(db, { id, operation, quantity }, now = Date.now()) {
  const c = find(db.cargo, id, 'cargo record');
  const store = find(db.warehouses, c.warehouseId, 'storage area');
  const q = Number(quantity);
  if (!(q > 0) || !Number.isInteger(q)) fail('Check the highlighted fields.', { quantity: 'Enter a whole number of tonnes greater than 0.' });
  const unload = operation === 'unload';
  let lots, patch;
  if (unload) {
    if (!['Arrived', 'Unloading'].includes(c.status)) fail('Record arrival before unloading.');
    const remaining = c.quantity - c.unloaded;
    if (q > remaining) fail('Check the highlighted fields.', { quantity: `Only ${num(remaining)} t remain on board.` });
    const free = store.capacity - warehouseStock(db, store.id);
    if (q > free) fail('Check the highlighted fields.', { quantity: `${store.name} has room for ${num(free)} t.` });
    lots = [...db.lots, { id: uid('l'), portId: c.portId, warehouseId: store.id, category: c.category, quantity: q, since: new Date(now).toISOString(), cargoId: c.id }];
    patch = { unloaded: c.unloaded + q, status: c.unloaded + q === c.quantity ? 'Stored' : 'Unloading' };
  } else {
    if (!['Stored', 'Loading'].includes(c.status)) fail('Cargo must be in storage before loading.');
    const held = db.lots.filter((l) => l.cargoId === c.id).reduce((s, l) => s + l.quantity, 0);
    const available = Math.min(held, c.unloaded - c.loaded);
    if (q > available) fail('Check the highlighted fields.', { quantity: `Only ${num(available)} t of this consignment are in storage.` });
    lots = drawDown(db.lots, (l) => l.cargoId === c.id, q);
    patch = { loaded: c.loaded + q, status: c.loaded + q === c.quantity ? 'Completed' : 'Loading' };
  }
  const verb = unload ? 'Unloaded' : 'Loaded';
  patch.history = [...c.history, { time: new Date(now).toISOString(), event: `${verb} ${num(q)} t` }];
  const next = { ...db, lots, cargo: replace(db.cargo, id, patch), transactions: [transaction(store, c.category, unload ? 'in' : 'out', q, c.ref, now), ...db.transactions].slice(0, 1000) };
  return log(next, c.portId, 'cargo', `${c.ref}: ${verb.toLowerCase()} ${num(q)} t`, now);
}

/* ---------- storage ---------- */
export function saveWarehouse(db, data, now = Date.now()) {
  const e = {};
  text(e, data, 'name', 'a name');
  oneOf(e, data, 'kind', STORAGE_KINDS, 'a storage type');
  oneOf(e, data, 'category', CARGO_CATEGORIES, 'a cargo category');
  positive(e, data, 'capacity', 'a capacity');
  const name = String(data.name ?? '').trim();
  if (db.warehouses.some((w) => w.portId === data.portId && w.id !== data.id && w.name.toLowerCase() === name.toLowerCase())) e.name = 'This name is already in use.';
  if (data.id && Number(data.capacity) < warehouseStock(db, data.id)) e.capacity = `Current stock is ${num(warehouseStock(db, data.id))} t.`;
  if (data.id && db.lots.some((l) => l.warehouseId === data.id && l.category !== data.category)) e.category = 'Empty this area before changing its category.';
  check(e);
  const record = { id: data.id || uid('w'), portId: data.portId, name, kind: data.kind, capacity: Number(data.capacity), categories: [data.category] };
  const warehouses = data.id ? replace(db.warehouses, data.id, record) : [...db.warehouses, record];
  return log({ ...db, warehouses }, data.portId, 'inventory', `${name} ${data.id ? 'updated' : 'added'}`, now);
}

export function deleteWarehouse(db, { id }, now = Date.now()) {
  const w = find(db.warehouses, id, 'storage area');
  if (warehouseStock(db, id) > 0) fail('Remove all stock before deleting this storage area.');
  if (db.cargo.some((c) => c.warehouseId === id && c.status !== 'Completed')) fail('Open cargo records still point to this storage area.');
  return log({ ...db, warehouses: db.warehouses.filter((x) => x.id !== id) }, w.portId, 'inventory', `${w.name} removed`, now);
}

export function adjustInventory(db, { warehouseId, type, quantity, reference }, now = Date.now()) {
  const w = find(db.warehouses, warehouseId, 'storage area');
  const q = Number(quantity);
  const e = {};
  oneOf(e, { type }, 'type', ['in', 'out'], 'addition or removal');
  if (!(q > 0)) e.quantity = 'Enter a quantity greater than 0.';
  if (!String(reference ?? '').trim()) e.reference = 'Enter a document reference.';
  const stock = warehouseStock(db, warehouseId);
  if (type === 'in' && q > w.capacity - stock) e.quantity = `Only ${num(w.capacity - stock)} t of space is free.`;
  // manual removals may only draw general stock, never a registered consignment
  const general = db.lots.filter((l) => l.warehouseId === warehouseId && !l.cargoId).reduce((s, l) => s + l.quantity, 0);
  if (type === 'out' && q > general) e.quantity = `Only ${num(general)} t of unassigned stock can be removed. Use cargo loading for consignments.`;
  check(e);
  const category = w.categories[0];
  const lots = type === 'in'
    ? [...db.lots, { id: uid('l'), portId: w.portId, warehouseId, category, quantity: q, since: new Date(now).toISOString(), cargoId: null }]
    : drawDown(db.lots, (l) => l.warehouseId === warehouseId && !l.cargoId, q);
  const next = { ...db, lots, transactions: [transaction(w, category, type, q, reference.trim(), now), ...db.transactions].slice(0, 1000) };
  return log(next, w.portId, 'inventory', `${num(q)} t ${type === 'in' ? 'added to' : 'removed from'} ${w.name}`, now);
}

/* ---------- alerts ---------- */
export const acknowledgeRisk = (db, { id }) => ({ ...db, acknowledged: [...new Set([...db.acknowledged, id])] });
export const markNotificationsRead = (db, { ids }) => ({ ...db, readNotifications: [...new Set([...db.readNotifications, ...ids])].slice(-500) });


