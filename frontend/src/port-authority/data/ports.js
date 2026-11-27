/** Coastal ports. `managed: true` ports can be selected in the top bar. Positions are approximate. */
export const PORTS = [
  { id: 'kandla', name: 'Deendayal (Kandla)', code: 'INIXY', lat: 22.98, lng: 70.22 },
  { id: 'mumbai', name: 'Nhava Sheva', code: 'INNSA', lat: 18.95, lng: 72.95, managed: true, handlingCapacity: 52000 },
  { id: 'mormugao', name: 'Mormugao', code: 'INMRM', lat: 15.41, lng: 73.8 },
  { id: 'mangalore', name: 'New Mangalore', code: 'INNML', lat: 12.93, lng: 74.81 },
  { id: 'kochi', name: 'Kochi', code: 'INCOK', lat: 9.97, lng: 76.25, managed: true, handlingCapacity: 30000 },
  { id: 'tuticorin', name: 'V.O. Chidambaranar', code: 'INTUT', lat: 8.75, lng: 78.2 },
  { id: 'chennai', name: 'Chennai', code: 'INMAA', lat: 13.1, lng: 80.3, managed: true, handlingCapacity: 42000 },
  { id: 'vizag', name: 'Visakhapatnam', code: 'INVTZ', lat: 17.69, lng: 83.29, managed: true, handlingCapacity: 46000 },
  { id: 'paradip', name: 'Paradip', code: 'INPRT', lat: 20.26, lng: 86.67 },
  { id: 'haldia', name: 'Haldia', code: 'INHAL', lat: 22.02, lng: 88.08 },
];
export const MANAGED_PORTS = PORTS.filter((p) => p.managed);
export const portById = (id) => PORTS.find((p) => p.id === id);

/* Offshore waypoints keep routes at sea. */
const W = {
  gulfKutch: [22.4, 69.0], offMumbai: [18.8, 72.4], offGoa: [15.4, 73.3], offMangalore: [12.9, 74.4],
  offKochi: [9.9, 75.8], capeComorin: [7.5, 77.4], southLanka: [5.6, 80.5], eastLanka: [7.8, 82.4],
  offChennai: [13.1, 80.8], offKakinada: [16.4, 82.9], offVizag: [17.5, 83.6], offParadip: [19.9, 87.0], sandheads: [21.0, 88.1],
};
const pos = (id) => { const p = portById(id); return [p.lat, p.lng]; };
const route = (from, to, via = []) => ({ id: `${from}-${to}`, from, to, path: [pos(from), ...via.map((k) => W[k]), pos(to)] });

export const ROUTES = [
  route('kandla', 'mumbai', ['gulfKutch', 'offMumbai']),
  route('mumbai', 'mormugao', ['offMumbai', 'offGoa']),
  route('mormugao', 'mangalore', ['offGoa', 'offMangalore']),
  route('mangalore', 'kochi', ['offMangalore', 'offKochi']),
  route('mumbai', 'kochi', ['offMumbai', 'offGoa', 'offMangalore', 'offKochi']),
  route('kochi', 'tuticorin', ['offKochi', 'capeComorin']),
  route('tuticorin', 'chennai', ['southLanka', 'eastLanka', 'offChennai']),
  route('kochi', 'chennai', ['offKochi', 'capeComorin', 'southLanka', 'eastLanka', 'offChennai']),
  route('chennai', 'vizag', ['offChennai', 'offKakinada', 'offVizag']),
  route('vizag', 'paradip', ['offVizag', 'offParadip']),
  route('paradip', 'haldia', ['offParadip', 'sandheads']),
];
