import { portById } from './ports';
import { companyById } from './companies';
import { buildRoute, routeLengthNm } from '../utils/geo';
import { addHours, daysFromNow } from '../utils/format';

const cargo = (id, name, category, quantity, unit, origin, destination, weight, dims, storage, handling, status, ageDays) => ({
  id, name, category, quantity, unit, origin, destination, weight, dims, storage, handling, status, createdAt: daysFromNow(-ageDays),
});

const cargoList = [
  cargo('CG-1001', 'Raw cashew kernels', 'Agricultural products', 850, 'tons', 'NMP', 'JNP', 850, { l: 12, w: 2.4, h: 2.6 }, 'Cool and dry', ['Keep dry'], 'In transit', 40),
  cargo('CG-1002', 'Areca nut (bagged)', 'Agricultural products', 600, 'tons', 'NMP', 'KOC', 600, { l: 10, w: 2.4, h: 2.4 }, 'Covered warehouse', ['Keep dry', 'Stack limit'], 'In transit', 35),
  cargo('CG-1003', 'Parboiled rice', 'Food products', 1400, 'tons', 'KOC', 'NMP', 1400, { l: 12, w: 2.4, h: 2.6 }, 'Covered warehouse', ['Keep dry'], 'Awaiting transport', 22),
  cargo('CG-1004', 'Steel rebar bundles', 'Construction materials', 2200, 'tons', 'JNP', 'CHE', 2200, { l: 12, w: 1.2, h: 1.2 }, 'Ambient open yard', ['Lashing required'], 'Registered', 18),
  cargo('CG-1005', 'NPK fertiliser (50 kg bags)', 'Fertilizers', 3000, 'bags', 'MRM', 'TUT', 150, { l: 6, w: 2.4, h: 2.4 }, 'Covered warehouse', ['Keep dry', 'Hazardous'], 'Stored at port', 30),
  cargo('CG-1006', 'Auto components (20 ft)', 'Industrial goods', 24, 'containers (TEU)', 'CHE', 'NMP', 360, { l: 6.1, w: 2.4, h: 2.6 }, 'Covered warehouse', ['Fragile'], 'Delivered', 60),
  cargo('CG-1007', 'Frozen fish blocks', 'Food products', 18, 'pallets', 'NMP', 'KOC', 27, { l: 1.2, w: 1, h: 1.6 }, 'Refrigerated', ['Temperature controlled'], 'Registered', 6),
  cargo('CG-1008', 'Cement (bulk)', 'Construction materials', 4500, 'tons', 'KDL', 'MRM', 4500, { l: 0, w: 0, h: 0 }, 'Ambient open yard', ['Keep dry'], 'Stored at port', 14),
];

function mkShipment({ id, requestId, cargoId, companyId, source, destination, quantity, unit, status, progress, departDays, stageAgeMs = 0, delayHours = 0, flags = {} }) {
  const c = companyById(companyId);
  const route = buildRoute(portById(source), portById(destination));
  const nm = routeLengthNm(route);
  const hours = nm / c.speedKn;
  const departure = daysFromNow(departDays);
  const now = Date.now();
  return {
    id, requestId, cargoId, companyId, vessel: c.vessel, source, destination, quantity, unit, status, progress, route,
    distanceNm: Math.round(nm), departure, eta: addHours(departure, hours + delayHours), delayHours,
    cost: Math.round(nm * c.ratePerTonNm * (unit === 'tons' ? quantity : quantity * 0.5)),
    stageAt: now - stageAgeMs, flags: { delayAt: null, weatherAt: null, delayed: delayHours > 0, ...flags },
    history: [{ event: 'Booking confirmed', at: addHours(departure, -48) }, ...(status !== 'Scheduled' ? [{ event: 'Cargo loading started', at: addHours(departure, -6) }] : []), ...(['In transit', 'Unloading', 'Delivered'].includes(status) ? [{ event: `Vessel departed ${portById(source).city}`, at: departure }] : [])],
  };
}

const shipments = [
  mkShipment({ id: 'SHP-2041', requestId: 'RQ-3001', cargoId: 'CG-1001', companyId: 'SC3', source: 'NMP', destination: 'JNP', quantity: 850, unit: 'tons', status: 'In transit', progress: 38, departDays: -1.2, flags: { delayAt: 60, weatherAt: 55 } }),
  mkShipment({ id: 'SHP-2042', requestId: 'RQ-3002', cargoId: 'CG-1002', companyId: 'SC1', source: 'NMP', destination: 'KOC', quantity: 600, unit: 'tons', status: 'In transit', progress: 72, departDays: -1.5, delayHours: 6, flags: { delayed: true } }),
  mkShipment({ id: 'SHP-2043', requestId: 'RQ-3003', cargoId: 'CG-1006', companyId: 'SC2', source: 'CHE', destination: 'NMP', quantity: 24, unit: 'containers (TEU)', status: 'Delivered', progress: 100, departDays: -14 }),
  mkShipment({ id: 'SHP-2044', requestId: 'RQ-3004', cargoId: 'CG-1003', companyId: 'SC1', source: 'KOC', destination: 'NMP', quantity: 1400, unit: 'tons', status: 'Loading', progress: 0, departDays: 0.4, stageAgeMs: 4000 }),
];

const req = (id, cargoId, source, destination, quantity, unit, status, daysAgo, companyId = null, extra = {}) => ({
  id, cargoId, source, destination, quantity, unit, status, companyId, date: daysFromNow(extra.dateDays ?? 5),
  requirements: extra.requirements ?? 'Standard delivery, dry stowage.', estCost: extra.estCost ?? null,
  createdAt: daysFromNow(-daysAgo), statusAt: Date.now(), reason: extra.reason ?? '',
  history: [{ status: 'Draft', at: daysFromNow(-daysAgo) }, ...(status !== 'Draft' ? [{ status, at: daysFromNow(-daysAgo + 0.5) }] : [])],
});

const requests = [
  req('RQ-3001', 'CG-1001', 'NMP', 'JNP', 850, 'tons', 'Completed', 6, 'SC3', { dateDays: -1, estCost: 590000 }),
  req('RQ-3002', 'CG-1002', 'NMP', 'KOC', 600, 'tons', 'Completed', 7, 'SC1', { dateDays: -1.5, estCost: 205000 }),
  req('RQ-3003', 'CG-1006', 'CHE', 'NMP', 24, 'containers (TEU)', 'Completed', 20, 'SC2', { dateDays: -14, estCost: 310000 }),
  req('RQ-3004', 'CG-1003', 'KOC', 'NMP', 1400, 'tons', 'Accepted', 3, 'SC1', { dateDays: 1, estCost: 590000 }),
  req('RQ-3005', 'CG-1004', 'JNP', 'CHE', 2200, 'tons', 'Draft', 1, null, { dateDays: 9 }),
  req('RQ-3006', 'CG-1005', 'MRM', 'TUT', 150, 'tons', 'Rejected', 8, 'SC4', { dateDays: 4, reason: 'No capacity for hazardous-segregated stowage on the requested sailing.' }),
];

const n = (id, type, title, body, hoursAgo, read = false, link = '/notifications') => ({ id, type, title, body, at: addHours(new Date().toISOString(), -hoursAgo), read, link });
const notifications = [
  n('N-1', 'delay', 'Shipment SHP-2042 delayed', 'ETA moved by 6 hours due to a port-approach speed restriction at Cochin.', 2),
  n('N-2', 'weather', 'Weather advisory on SHP-2041', 'Moderate swell expected off the Konkan coast within 18 hours.', 5),
  n('N-3', 'request', 'Request RQ-3004 accepted', 'Konkan Maritime Lines accepted your Kochi to New Mangalore request.', 9),
  n('N-4', 'shipment', 'Cargo loading started', 'MV Konkan Pride has begun loading parboiled rice at Cochin Port.', 1),
  n('N-5', 'request', 'Request RQ-3006 rejected', 'Coromandel Bulk Shipping declined: no hazardous-segregated capacity.', 30, true),
  n('N-6', 'delivery', 'Delivery confirmed: SHP-2043', '24 TEU of auto components delivered to New Mangalore Port.', 96, true),
];

export const monthly = [
  { m: 'Jun', moved: 3100 }, { m: 'Jul', moved: 2700 }, { m: 'Aug', moved: 3400 }, { m: 'Sep', moved: 4200 },
  { m: 'Oct', moved: 4900 }, { m: 'Nov', moved: 3800 },
];

export const company = {
  name: 'Western Ghats Agro Exports Pvt Ltd', location: 'Mangaluru, Karnataka', gstin: '29AABCW1234F1Z5', email: 'logistics@wgagro.example', phone: '+91 824 555 0142',
};
export const employees = [
  { id: 'U1', name: 'Anitha Shetty', role: 'Admin', email: 'anitha@wgagro.example' },
  { id: 'U2', name: 'Ravi Kamath', role: 'Cargo Manager', email: 'ravi@wgagro.example' },
  { id: 'U3', name: 'Farah Khan', role: 'Viewer', email: 'farah@wgagro.example' },
];

export const createInitialState = () => ({ version: 1, cargo: cargoList, requests, shipments, notifications, company, employees, currentUserId: 'U1' });
