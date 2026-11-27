export const company = { name: 'Konkan Maritime Ltd', regNo: 'U61100KA2009PLC049812', registeredOn: '2009-04-14', address: 'Hampankatta, Mangaluru, Karnataka 575001', email: 'ops@konkanmaritime.example', phone: '+91 824 245 0100' }
export const roles = ['Admin', 'Fleet Manager', 'Operations', 'Viewer']
export const employees = [
  { id: 'e1', name: 'Ananya Shetty', email: 'ananya@konkanmaritime.example', role: 'Admin' },
  { id: 'e2', name: 'Ravi Poojary', email: 'ravi@konkanmaritime.example', role: 'Fleet Manager' },
  { id: 'e3', name: 'Farhan Khan', email: 'farhan@konkanmaritime.example', role: 'Operations' }
]
export const perms = {
  'Fleet Manager': ['Fleet Management', 'Voyages', 'Vessel Tracking', 'Route Planning'],
  Operations: ['Voyages', 'Cargo Requests', 'Cargo Management', 'Shipments', 'Port Coordination', 'Risk & Weather'],
  Viewer: ['Vessel Tracking', 'Analytics & Reports']
}
