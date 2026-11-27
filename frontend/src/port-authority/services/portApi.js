/**
 * Port data service.
 *
 * Currently uses in-memory dummy data.
 * Later, replace the implementation with backend API calls.
 */

import { createSeed } from '../data/seed.js';
import * as ops from './operations.js';
import { simulateTick } from './simulation.js';

// In-memory data cache
let cache = null;

// Initialize dummy data once
function load() {
  if (!cache) {
    cache = createSeed();
  }

  return cache;
}

// Update in-memory data
function commit(next) {
  cache = next;
  return { db: cache };
}

// Generic mutation handler
const mutation = (op) => async (payload) => {
  const next = op(load(), payload, Date.now());
  return commit(next);
};

export const portApi = {
  // Get initial data
  getSnapshot: async () => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return { db: load() };
  },

  // Restore original dummy data
  reset: async () => {
    return commit(createSeed());
  },

  // Simulate live port activity
  simulate: async () => {
    return commit(simulateTick(load()));
  },

  // Vessel operations
  createVessel: mutation(ops.addVessel),
  deleteVessel: mutation(ops.deleteVessel),
  markArrived: mutation(ops.markArrived),
  dockVessel: mutation(ops.dockVessel),
  departVessel: mutation(ops.departVessel),

  // Berth operations
  saveBerth: mutation(ops.saveBerth),
  deleteBerth: mutation(ops.deleteBerth),
  saveAssignment: mutation(ops.saveAssignment),
  cancelAssignment: mutation(ops.cancelAssignment),

  // Cargo operations
  registerCargo: mutation(ops.registerCargo),
  deleteCargo: mutation(ops.deleteCargo),
  setCargoStatus: mutation(ops.setCargoStatus),
  recordHandling: mutation(ops.recordHandling),

  // Inventory operations
  saveWarehouse: mutation(ops.saveWarehouse),
  deleteWarehouse: mutation(ops.deleteWarehouse),
  adjustInventory: mutation(ops.adjustInventory),

  // Risk and notification operations
  acknowledgeRisk: mutation(ops.acknowledgeRisk),
  markNotificationsRead: mutation(ops.markNotificationsRead),
};