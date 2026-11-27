/** Risk detection and supply-demand analysis. Rule based and explainable. */
import { BERTH_COMPATIBILITY, BERTH_TYPES, CARGO_CATEGORIES } from '../data/reference.js';
import { portById } from '../data/ports.js';
import { DAY, HOUR, dateTime, num, pct, sum } from '../utils/format.js';
import { offTrackNm } from '../utils/geo.js';
import { dailyDemand, storageRequirement } from './forecast.js';
import { byPort, delayedCargo, isLive, metrics, waitingHoursOf, warehouseSummaries } from './selectors.js';

export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];

export function weatherSeverity({ windKn, waveM, rainMm }) {
  if (windKn >= 34 || waveM >= 3.5 || rainMm >= 65) return 'Critical';
  if (windKn >= 28 || waveM >= 2.5 || rainMm >= 40) return 'High';
  if (windKn >= 22 || waveM >= 2 || rainMm >= 20) return 'Medium';
  return null;
}

export function detectRisks(db, portId, now = Date.now(), { storageThreshold = 85 } = {}) {
  const risks = [];
  const add = (id, severity, category, title, detail, affected, actions) => risks.push({ id: `${portId}:${id}`, severity, category, title, detail, affected, actions, acknowledged: db.acknowledged.includes(`${portId}:${id}`) });
  const vessels = byPort(db.vessels, portId);
  const incoming = vessels.filter((v) => v.status === 'incoming' || v.status === 'waiting');
  const w = db.weather[portId];
  const sea = w && weatherSeverity(w);
  if (sea) {
    add('weather', sea, 'Weather', `${w.condition} with ${w.windKn} kn winds`, `Waves ${w.waveM} m, rainfall ${w.rainMm} mm, visibility ${w.visibilityKm} km.`, incoming.map((v) => v.name),
      ['Advise inbound masters of conditions at the approach', 'Review pilot boarding and towage availability', 'Suspend crane work if gusts exceed terminal limits']);
  }
  for (const v of vessels) {
    const late = (Date.parse(v.eta) - Date.parse(v.scheduledEta)) / HOUR;
    if (v.status === 'incoming' && late > 3) {
      add(`delay-${v.id}`, late > 12 ? 'High' : 'Medium', 'Vessel delay', `${v.name} is running ${Math.round(late)} h late`, `Revised ETA ${dateTime(v.eta)}; planned ${dateTime(v.scheduledEta)}.`, [v.name],
        ['Confirm the revised ETA with the agent', 'Re-plan the berth window', 'Notify the stevedoring gang of the new time']);
    }
    const waited = waitingHoursOf(v, now);
    if (waited > 12) {
      add(`wait-${v.id}`, waited > 36 ? 'High' : 'Medium', 'Vessel delay', `${v.name} has waited ${Math.round(waited)} h at anchorage`, 'Prolonged waiting adds demurrage exposure.', [v.name],
        ['Assign the next compatible berth', 'Check whether a completed vessel can sail earlier']);
    }
    if (v.status === 'incoming' || v.status === 'departing') {
      const off = offTrackNm(v.position, v.path);
      if (off > 12) {
        add(`deviation-${v.id}`, off > 50 ? 'Critical' : 'High', 'Route deviation', `${v.name} is ${Math.round(off)} nm off the planned route`, `On passage ${portById(v.origin).name} to ${portById(v.destination).name}.`, [v.name],
          ['Contact the vessel on VHF or through the agent', 'Verify the AIS position', 'Inform the coast guard if contact cannot be made']);
      }
    }
  }
  for (const s of warehouseSummaries(db, portId, now)) {
    if (s.utilization >= storageThreshold) {
      add(`storage-${s.id}`, s.utilization >= 95 ? 'Critical' : 'High', 'Storage shortage', `${s.name} is ${pct(s.utilization)} full`, `${num(s.free)} t of space remains.`, [s.name],
        ['Expedite delivery of long-dwell cargo', 'Divert new arrivals to alternative storage', 'Hold unloading that would exceed capacity']);
    }
  }
  const m = metrics(db, portId, now);
  if (m.congestion === 'High' || m.congestion === 'Critical') {
    add('congestion', m.congestion, 'Congestion', `Port congestion is ${m.congestion.toLowerCase()} (index ${m.congestionIndex})`, `${m.waiting} waiting, berth utilisation ${pct(m.berthUtilization)}.`, vessels.filter((v) => v.status === 'waiting').map((v) => v.name),
      ['Prioritise berthing by waiting time', 'Add a handling shift on occupied berths', 'Ask inbound vessels to slow steam']);
  }
  for (const a of db.assignments.filter((x) => x.portId === portId && x.status === 'scheduled')) {
    const holder = db.assignments.find((x) => x.berthId === a.berthId && x.status === 'active');
    if (holder && Math.max(Date.parse(holder.end), now) > Date.parse(a.start)) {
      const v = db.vessels.find((x) => x.id === a.vesselId);
      add(`conflict-${a.id}`, 'Medium', 'Congestion', `Berth for ${v.name} may not be free on time`, `The current occupant is still alongside at the reserved time.`, [v.name], ['Move the reservation to another berth', 'Expedite the departing vessel']);
    }
  }
  const delays = delayedCargo(db, portId, now);
  if (delays.length) {
    add('handling', delays.length > 3 ? 'High' : 'Low', 'Cargo handling', `${delays.length} consignment${delays.length > 1 ? 's are' : ' is'} delayed or on hold`, 'Open for more than 24 hours, or held.', delays.map((c) => c.ref),
      ['Clear documentation holds', 'Reallocate equipment to the oldest consignments']);
  }
  return risks.sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity));
}

const verdict = (used) => (used > 100 ? 'Shortage' : used > 85 ? 'Tight' : used < 50 ? 'Excess capacity' : 'Balanced');
const row = (name, demand, capacity) => {
  const utilization = capacity ? (demand / capacity) * 100 : demand ? 999 : 0;
  return { name, demand: Math.round(demand), capacity: Math.round(capacity), gap: Math.round(capacity - demand), utilization, verdict: verdict(utilization) };
};

export function supplyDemand(db, portId, days = 7, now = Date.now()) {
  const history = byPort(db.history, portId);
  const stores = warehouseSummaries(db, portId, now);
  const storage = CARGO_CATEGORIES.map((c) => row(c, storageRequirement(history, c, days), sum(stores.filter((s) => s.categories.includes(c)), (s) => s.capacity)));

  // each expected vessel goes to the first berth type able to take it
  const berths = byPort(db.berths, portId);
  const horizon = now + days * DAY;
  const expected = byPort(db.vessels, portId).filter((v) => v.status === 'waiting' || (v.status === 'incoming' && Date.parse(v.eta) <= horizon));
  const unassigned = expected.filter((v) => !db.assignments.some((a) => a.vesselId === v.id && isLive(a)));
  const berthRows = BERTH_TYPES.map((type) => {
    const demand = unassigned.filter((v) => BERTH_TYPES.find((t) => BERTH_COMPATIBILITY[t].includes(v.type)) === type).length;
    const free = berths.filter((b) => b.type === type && !b.maintenance && !db.assignments.some((a) => a.berthId === b.id && isLive(a))).length;
    return row(type, demand, free);
  });

  const handlingCapacity = portById(portId).handlingCapacity;
  const handling = row('Daily handling (t)', dailyDemand(history, 'All', days), handlingCapacity);

  const recommendations = [];
  storage.forEach((s) => {
    if (s.verdict === 'Shortage') recommendations.push({ level: 'High', text: `${s.name}: arrange ${num(-s.gap)} t of overflow storage or shorten dwell time.` });
    else if (s.verdict === 'Tight') recommendations.push({ level: 'Medium', text: `${s.name}: storage is tight at ${pct(s.utilization)}. Prioritise evacuation of older stock.` });
    else if (s.verdict === 'Excess capacity') recommendations.push({ level: 'Low', text: `${s.name}: ${num(s.gap)} t of space is likely to sit idle and could take overflow or short-term leases.` });
  });
  berthRows.forEach((b) => {
    if (b.verdict === 'Shortage') recommendations.push({ level: 'High', text: `${b.name} berths: ${b.demand} vessel(s) expected for ${b.capacity} open berth(s). Use compatible multipurpose berths or stagger arrivals.` });
  });
  if (handling.utilization > 85) recommendations.push({ level: handling.utilization > 100 ? 'High' : 'Medium', text: `Forecast handling uses ${pct(handling.utilization)} of daily capacity. Plan additional gangs and equipment.` });
  else recommendations.push({ level: 'Low', text: `Handling capacity covers forecast demand with ${pct(100 - handling.utilization)} headroom.` });
  const order = ['High', 'Medium', 'Low'];
  return { storage, berths: berthRows, handling, expected, recommendations: recommendations.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level)) };
}
