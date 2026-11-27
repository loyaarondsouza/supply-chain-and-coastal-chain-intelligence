
import { useMemo } from 'react';

import { usePort } from '../context/PortContext.jsx';

import {
  berthState,
  byPort,
  dailySeries,
  metrics,
  warehouseSummaries,
} from '../services/selectors.js';

import { detectRisks } from '../services/insights.js';

/**
 * Provides all data for the currently selected port.
 *
 * Currently uses dummy data through PortContext.
 * Later, the same interface can consume backend API data.
 */
export function usePortData() {
  const { db, portId, settings } = usePort();

  return useMemo(() => {
    // Safe defaults while data is loading
    if (!db) {
      return {
        db: null,
        portId,
        vessels: [],
        activeVessels: [],
        berths: [],
        assignments: [],
        cargo: [],
        warehouses: [],
        transactions: [],
        activity: [],
        history: [],
        series: [],
        metrics: null,
        risks: [],
        weather: null,
        vesselName: () => 'Unknown vessel',
      };
    }

    const vessels = byPort(db.vessels, portId);

    const berths = byPort(db.berths, portId).map((b) => ({
      ...b,
      state: berthState(db, b),
    }));

    return {
      db,
      portId,

      vessels,

      activeVessels: vessels.filter(
        (v) => v.status !== 'departed'
      ),

      berths,

      assignments: byPort(db.assignments, portId),

      cargo: byPort(db.cargo, portId),

      warehouses: warehouseSummaries(db, portId),

      transactions: byPort(db.transactions, portId)
        .slice()
        .sort(
          (a, b) =>
            Date.parse(b.time) - Date.parse(a.time)
        ),

      activity: byPort(db.activity, portId),

      history: byPort(db.history, portId),

      series: dailySeries(db, portId),

      metrics: metrics(db, portId),

      risks: detectRisks(
        db,
        portId,
        Date.now(),
        settings
      ),

      weather: db.weather?.[portId] ?? null,

      vesselName: (id) =>
        db.vessels.find((v) => v.id === id)?.name ||
        'Unknown vessel',
    };
  }, [db, portId, settings]);
}
