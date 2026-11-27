import { portById } from '../data/ports';
import { shippingCompanies } from '../data/companies';
import { buildRoute, routeLengthNm } from './geo';
import { addHours } from './format';

const TON_FACTOR = { tons: 1, kg: 0.001, 'containers (TEU)': 14, bags: 0.05, pallets: 1, 'm³': 0.8 };
export const toTons = (qty, unit) => Number(qty || 0) * (TON_FACTOR[unit] ?? 1);

// SIMULATED quote: distance x rate x tonnage. Not real pricing or availability.
export function quote(company, source, destination, quantity, unit, earliestIso) {
  const route = buildRoute(portById(source), portById(destination));
  const nm = routeLengthNm(route);
  const hours = nm / company.speedKn;
  const departure = addHours(earliestIso, company.departureGapDays * 24);
  return {
    company, route, distanceNm: Math.round(nm), hours: Math.round(hours), cost: Math.round(nm * company.ratePerTonNm * toTons(quantity, unit)),
    departure, arrival: addHours(departure, hours),
  };
}
export const quotesFor = (source, destination, quantity, unit, earliestIso) =>
  source && destination && source !== destination ? shippingCompanies.map((c) => quote(c, source, destination, quantity, unit, earliestIso)) : [];
