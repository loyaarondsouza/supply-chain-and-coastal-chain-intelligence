import { inventorySeed } from '../data/inventory';
import { toTons } from './pricing';

const OPEN = ['Submitted', 'Under review', 'Accepted'];

export function buildInventory({ cargo, requests }) {
  return inventorySeed.map((i) => {
    const c = cargo.find((x) => x.id === i.cargoId);
    if (!c) return null;
    const reserved = Math.min(c.quantity, requests.filter((r) => r.cargoId === c.id && OPEN.includes(r.status)).reduce((t, r) => t + r.quantity, 0));
    const daysStored = Math.max(0, Math.floor((Date.now() - new Date(i.storedSince).getTime()) / 86400e3));
    const left = i.freeDays - daysStored;
    const alerts = [];
    if (left < 0) alerts.push(`Free storage exceeded by ${-left} days`);
    else if (left <= 3) alerts.push(`Free storage ends in ${left} days`);
    if (c.storage === 'Refrigerated') alerts.push('Cold-chain monitoring required');
    return {
      ...i, name: c.name, category: c.category, unit: c.unit, storage: c.storage, quantity: c.quantity, reserved, available: c.quantity - reserved,
      tons: toTons(c.quantity, c.unit), daysStored, alerts, awaiting: c.quantity - reserved > 0,
    };
  }).filter(Boolean);
}
// Incoming / outgoing tonnage by port, from the company's shipments.
export function portFlow(shipments) {
  const flow = {};
  shipments.forEach((s) => {
    const t = toTons(s.quantity, s.unit);
    if (['Scheduled', 'Loading', 'In transit'].includes(s.status)) { (flow[s.destination] ??= { in: 0, out: 0 }).in += t; }
    if (['Scheduled', 'Loading'].includes(s.status)) { (flow[s.source] ??= { in: 0, out: 0 }).out += t; }
  });
  return flow;
}
