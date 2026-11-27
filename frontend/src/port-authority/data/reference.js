export const VESSEL_TYPES = ['Container', 'Bulk Carrier', 'Tanker', 'General Cargo', 'Ro-Ro'];
export const BERTH_TYPES = ['Container', 'Dry Bulk', 'Liquid Bulk', 'Multipurpose'];

/** Which vessel types each berth type can physically handle. */
export const BERTH_COMPATIBILITY = {
  Container: ['Container'],
  'Dry Bulk': ['Bulk Carrier', 'General Cargo'],
  'Liquid Bulk': ['Tanker'],
  Multipurpose: ['General Cargo', 'Ro-Ro', 'Container', 'Bulk Carrier'],
};

export const CARGO_CATEGORIES = ['Containers', 'Dry Bulk', 'Liquid Bulk', 'Break Bulk', 'Vehicles'];
export const STORAGE_KINDS = ['Warehouse', 'Container Yard', 'Open Yard', 'Tank Farm'];
export const CARGO_STATUSES = ['Expected', 'Arrived', 'Unloading', 'Stored', 'Loading', 'Completed', 'On Hold'];

/** Allowed manual status changes. Quantities are changed only by handling records. */
export const CARGO_TRANSITIONS = {
  Expected: ['Arrived', 'On Hold'],
  Arrived: ['Unloading', 'On Hold'],
  Unloading: ['On Hold'],
  Stored: ['Loading', 'On Hold'],
  Loading: ['On Hold'],
  'On Hold': ['Expected', 'Arrived', 'Unloading', 'Stored', 'Loading'],
  Completed: [],
};

export const COMPANIES = ['Sagar Meridian Lines', 'Konkan Bay Shipping', 'Coromandel Marine', 'Blue Monsoon Carriers', 'Lakshadweep Feeder Co', 'Eastern Tide Logistics'];
export const CARGO_OWNERS = ['Nilgiri Agro Exports', 'Deccan Steel Works', 'Malabar Spice Collective', 'Vaigai Textiles', 'Godavari Petrochem', 'Aravalli Auto Components'];
