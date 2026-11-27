export const ports = ['Mangaluru (New Mangalore)', 'Mumbai (JNPT)', 'Kochi', 'Chennai', 'Visakhapatnam', 'Kandla']
export const vessels = [
  { id: 'v1', name: 'MV Coastal Dawn', imo: '9387421', type: 'General Cargo', capacity: 12000, length: 145, width: 22, draft: 8.2, status: 'In transit', location: 'Off Karwar', voyage: 'VY-1042', active: true },
  { id: 'v2', name: 'MV Sagar Laxmi', imo: '9412038', type: 'Bulk Carrier', capacity: 28000, length: 190, width: 30, draft: 11.5, status: 'Docked', location: 'Kochi', voyage: 'VY-1039', active: true },
  { id: 'v3', name: 'MV Konkan Star', imo: '9356710', type: 'Container', capacity: 9000, length: 130, width: 21, draft: 7.4, status: 'Available', location: 'Mangaluru', voyage: null, active: true },
  { id: 'v4', name: 'MT Malabar Pride', imo: '9455192', type: 'Tanker', capacity: 20000, length: 170, width: 27, draft: 10.1, status: 'Maintenance', location: 'Mumbai', voyage: null, active: true }
]
export const voyages = [
  { id: 'VY-1042', vessel: 'MV Coastal Dawn', from: 'Mangaluru (New Mangalore)', to: 'Mumbai (JNPT)', status: 'In transit', eta: '2026-11-29' },
  { id: 'VY-1039', vessel: 'MV Sagar Laxmi', from: 'Kochi', to: 'Chennai', status: 'Loading', eta: '2026-12-02' },
  { id: 'VY-1036', vessel: 'MV Konkan Star', from: 'Mumbai (JNPT)', to: 'Mangaluru (New Mangalore)', status: 'Completed', eta: '2026-11-20', actualArrival: '2026-11-21' }
]
