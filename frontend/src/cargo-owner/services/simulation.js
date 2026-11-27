// Client-side simulation of request processing and vessel movement.
// A backend (FastAPI + websockets) would replace this module.
import { shippingCompanies, companyById } from '../data/companies';
import { portById } from '../data/ports';
import { quote } from '../utils/pricing';
import { uid } from '../utils/format';

const note = (type, title, body, link = '/notifications') => ({ id: uid('N'), type, title, body, link, read: false, at: new Date().toISOString() });
const moveReq = (r, status, now, extra = {}) => ({ ...r, ...extra, status, statusAt: now, history: [...r.history, { status, at: new Date(now).toISOString() }] });
const logShip = (s, event, now) => ({ ...s, history: [...s.history, { event, at: new Date(now).toISOString() }] });

export function tick(state, now = Date.now()) {
  const notes = [];
  const cargoStatus = {};
  const newShipments = [];

  let requests = state.requests.map((r) => {
    if (r.status === 'Submitted' && now - r.statusAt > 5000) {
      notes.push(note('request', `Request ${r.id} under review`, 'Shipping companies are reviewing your transportation request.'));
      return moveReq(r, 'Under review', now);
    }
    if (r.status === 'Under review' && now - r.statusAt > 9000) {
      const tons = r.unit === 'tons' ? r.quantity : r.estTons ?? 0;
      if (tons > 15000) {
        notes.push(note('request', `Request ${r.id} rejected`, 'Requested volume exceeds available capacity on this lane (simulated).'));
        return moveReq(r, 'Rejected', now, { reason: 'Requested volume exceeds available capacity on this lane (simulated).' });
      }
      const chosen = r.companyId ? companyById(r.companyId) : [...shippingCompanies].sort((a, b) => a.ratePerTonNm - b.ratePerTonNm)[0];
      const q = quote(chosen, r.source, r.destination, r.quantity, r.unit, new Date(Math.max(now, new Date(r.date).getTime())).toISOString());
      const ship = {
        id: uid('SHP'), requestId: r.id, cargoId: r.cargoId, companyId: chosen.id, vessel: chosen.vessel, source: r.source, destination: r.destination,
        quantity: r.quantity, unit: r.unit, status: 'Scheduled', progress: 0, route: q.route, distanceNm: q.distanceNm, departure: q.departure, eta: q.arrival,
        delayHours: 0, cost: q.cost, stageAt: now, flags: { delayAt: 55, weatherAt: 30, delayed: false },
        history: [{ event: 'Booking confirmed', at: new Date(now).toISOString() }],
      };
      newShipments.push(ship);
      cargoStatus[r.cargoId] = 'Awaiting transport';
      notes.push(note('request', `Request ${r.id} accepted`, `${chosen.name} accepted your request. Vessel: ${chosen.vessel}.`, '/shipments'));
      return moveReq(r, 'Accepted', now, { companyId: chosen.id, estCost: q.cost });
    }
    return r;
  });

  let shipments = state.shipments.map((s) => {
    const age = now - s.stageAt;
    const lane = `${portById(s.source)?.city} to ${portById(s.destination)?.city}`;
    if (s.status === 'Scheduled' && age > 10000) {
      notes.push(note('shipment', 'Cargo loading started', `${s.vessel} began loading at ${portById(s.source)?.name} (${s.id}).`));
      return logShip({ ...s, status: 'Loading', stageAt: now }, 'Cargo loading started', now);
    }
    if (s.status === 'Loading' && age > 10000) {
      cargoStatus[s.cargoId] = 'In transit';
      notes.push(note('shipment', 'Vessel departed', `${s.vessel} left ${portById(s.source)?.city} on ${lane} (${s.id}).`, '/track'));
      return logShip({ ...s, status: 'In transit', stageAt: now }, `Vessel departed ${portById(s.source)?.city}`, now);
    }
    if (s.status === 'In transit') {
      const progress = Math.min(100, s.progress + 1.2);
      let next = { ...s, progress, flags: { ...s.flags } };
      const { delayAt, weatherAt } = s.flags;
      if (weatherAt && s.progress < weatherAt && progress >= weatherAt) {
        notes.push(note('weather', `Weather alert on ${s.id}`, `Rough seas ahead for ${s.vessel}. The master may adjust speed.`, '/track'));
        next = logShip(next, 'Weather advisory received', now);
      }
      if (delayAt && s.progress < delayAt && progress >= delayAt && !s.flags.delayed) {
        next.flags.delayed = true; next.delayHours = 5; next.eta = new Date(new Date(s.eta).getTime() + 5 * 3600e3).toISOString();
        notes.push(note('delay', `Shipment ${s.id} delayed`, 'ETA moved by 5 hours due to port congestion at the destination.', '/track'));
        next = logShip(next, 'ETA revised (+5 h)', now);
      }
      if (progress >= 100) {
        notes.push(note('shipment', 'Vessel arrived', `${s.vessel} arrived at ${portById(s.destination)?.name} (${s.id}).`, '/track'));
        return logShip({ ...next, status: 'Unloading', stageAt: now }, 'Vessel arrived, unloading started', now);
      }
      return next;
    }
    if (s.status === 'Unloading' && age > 8000) {
      cargoStatus[s.cargoId] = 'Delivered';
      notes.push(note('delivery', `Delivery confirmed: ${s.id}`, `Cargo delivered to ${portById(s.destination)?.name}.`, '/shipments'));
      return logShip({ ...s, status: 'Delivered', stageAt: now }, 'Delivery confirmed', now);
    }
    return s;
  });

  shipments = [...shipments, ...newShipments];
  const delivered = new Set(shipments.filter((s) => s.status === 'Delivered').map((s) => s.requestId));
  requests = requests.map((r) => (r.status === 'Accepted' && delivered.has(r.id) ? moveReq(r, 'Completed', now) : r));

  if (!notes.length && !Object.keys(cargoStatus).length && shipments.every((s, i) => s === state.shipments[i] || i >= state.shipments.length) && requests.every((r, i) => r === state.requests[i]) && !newShipments.length) {
    return state;
  }
  return {
    ...state, requests, shipments,
    cargo: state.cargo.map((c) => (cargoStatus[c.id] ? { ...c, status: cargoStatus[c.id] } : c)),
    notifications: [...notes.reverse(), ...state.notifications],
  };
}
