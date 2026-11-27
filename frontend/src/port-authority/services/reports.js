import { CARGO_CATEGORIES } from '../data/reference.js';
import { sum } from '../utils/format.js';
import { congestionLevel, dailySeries } from './selectors.js';

const date = { key: 'date', label: 'Date' };
const n = (key, label) => ({ key, label, numeric: true });
const total = (h) => sum(Object.values(h.volumes));

export const REPORTS = {
  throughput: { title: 'Cargo throughput', unit: 't', chart: [['total', 'Tonnes handled']], columns: [date, ...CARGO_CATEGORIES.map((c) => n(c, `${c} (t)`)), n('total', 'Total (t)')], map: (h) => ({ ...Object.fromEntries(CARGO_CATEGORIES.map((c) => [c, h.volumes[c] || 0])), total: total(h) }) },
  traffic: { title: 'Vessel arrivals and departures', unit: 'vessels', chart: [['arrivals', 'Arrivals'], ['departures', 'Departures']], columns: [date, n('arrivals', 'Arrivals'), n('departures', 'Departures')], map: (h) => ({ arrivals: h.arrivals, departures: h.departures }) },
  berths: { title: 'Berth utilisation', unit: '%', chart: [['berthUtilization', 'Utilisation %']], columns: [date, n('berthUtilization', 'Berth utilisation (%)')], map: (h) => ({ berthUtilization: h.berthUtilization }) },
  turnaround: { title: 'Vessel turnaround time', unit: 'hours', chart: [['turnaroundHours', 'Turnaround h'], ['waitingHours', 'Waiting h']], columns: [date, n('turnaroundHours', 'Turnaround (h)'), n('waitingHours', 'Waiting (h)')], map: (h) => ({ turnaroundHours: h.turnaroundHours, waitingHours: h.waitingHours }) },
  congestion: { title: 'Port congestion', unit: 'index', chart: [['congestionIndex', 'Congestion index']], columns: [date, n('congestionIndex', 'Index (0-100)'), { key: 'level', label: 'Level' }, n('waitingHours', 'Average waiting (h)')], map: (h) => ({ congestionIndex: h.congestionIndex, level: congestionLevel(h.congestionIndex), waitingHours: h.waitingHours }) },
  warehouse: { title: 'Warehouse utilisation', unit: '%', chart: [['warehouseUtilization', 'Utilisation %']], columns: [date, n('warehouseUtilization', 'Storage utilisation (%)')], map: (h) => ({ warehouseUtilization: h.warehouseUtilization }) },
  handling: { title: 'Cargo handling performance', unit: 't per hour', chart: [['productivity', 'Tonnes per hour']], columns: [date, n('productivity', 'Productivity (t/h)'), n('delayHours', 'Delay (h)'), n('total', 'Tonnes handled')], map: (h) => ({ productivity: h.productivity, delayHours: h.delayHours, total: total(h) }) },
};

export function buildReport(db, portId, type, from, to) {
  const def = REPORTS[type];
  return dailySeries(db, portId).filter((h) => h.date >= from && h.date <= to).map((h) => ({ date: h.date, ...def.map(h) }));
}
