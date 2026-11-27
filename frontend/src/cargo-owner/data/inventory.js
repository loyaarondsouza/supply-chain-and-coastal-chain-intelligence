import { daysFromNow } from '../utils/format';
// Mock stock held at ports. Replace with the inventory API later.
export const inventorySeed = [
  { id: 'INV-01', cargoId: 'CG-1005', port: 'MRM', location: 'Shed 4, Bay B', storedSince: daysFromNow(-30), freeDays: 21 },
  { id: 'INV-02', cargoId: 'CG-1008', port: 'MRM', location: 'Open yard 2', storedSince: daysFromNow(-14), freeDays: 21 },
  { id: 'INV-03', cargoId: 'CG-1003', port: 'KOC', location: 'Warehouse 2', storedSince: daysFromNow(-3), freeDays: 14 },
  { id: 'INV-04', cargoId: 'CG-1004', port: 'JNP', location: 'Yard C', storedSince: daysFromNow(-9), freeDays: 14 },
  { id: 'INV-05', cargoId: 'CG-1007', port: 'NMP', location: 'Reefer block 1', storedSince: daysFromNow(-5), freeDays: 7 },
];
