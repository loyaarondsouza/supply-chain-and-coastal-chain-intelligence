// Data-access boundary. Swap these async methods for FastAPI calls (fetch/axios) later;
// the rest of the app only talks to the context actions.
import { createInitialState } from '../data/mock';
import { tick } from './simulation';
import { uid } from '../utils/format';

const iso = () => new Date().toISOString();
let cache = null;

function load() {
  if (!cache) cache = createInitialState();
  return cache;
}

function commit(next) {
  cache = next;
  return { state: cache };
}

export const cargoApi = {
  getSnapshot: async () => ({ state: load() }),

  reset: async () => commit(createInitialState()),

  tick: async (now = Date.now()) => commit(tick(load(), now)),

  addCargo: async (cargo) => {
    const cur = load();
    return commit({ ...cur, cargo: [cargo, ...cur.cargo] });
  },

  updateCargo: async (id, data) => {
    const cur = load();
    return commit({
      ...cur,
      cargo: cur.cargo.map((c) => (c.id === id ? { ...c, ...data } : c)),
    });
  },

  deleteCargo: async (id) => {
    const cur = load();
    return commit({
      ...cur,
      cargo: cur.cargo.filter((c) => c.id !== id),
    });
  },

  createRequest: async (request) => {
    const cur = load();
    return commit({
      ...cur,
      requests: [request, ...cur.requests],
      cargo:
        request.status === 'Submitted'
          ? cur.cargo.map((c) =>
              c.id === request.cargoId && c.status === 'Registered' ? { ...c, status: 'Awaiting transport' } : c
            )
          : cur.cargo,
      notifications:
        request.status === 'Submitted'
          ? [
              {
                id: uid('N'),
                type: 'request',
                title: `Request ${request.id} submitted`,
                body: 'Sent to shipping companies for review.',
                at: iso(),
                read: false,
                link: '/requests',
              },
              ...cur.notifications,
            ]
          : cur.notifications,
    });
  },

  setRequestStatus: async (id, status) => {
    const cur = load();
    return commit({
      ...cur,
      requests: cur.requests.map((r) =>
        r.id === id ? { ...r, status, statusAt: Date.now(), history: [...r.history, { status, at: iso() }] } : r
      ),
    });
  },

  markRead: async (id, read = true) => {
    const cur = load();
    return commit({
      ...cur,
      notifications: cur.notifications.map((n) => (n.id === id ? { ...n, read } : n)),
    });
  },

  markAllRead: async () => {
    const cur = load();
    return commit({
      ...cur,
      notifications: cur.notifications.map((n) => ({ ...n, read: true })),
    });
  },

  saveCompany: async (data) => {
    const cur = load();
    return commit({ ...cur, company: { ...cur.company, ...data } });
  },

  saveEmployee: async (emp) => {
    const cur = load();
    return commit({
      ...cur,
      employees: cur.employees.some((e) => e.id === emp.id)
        ? cur.employees.map((e) => (e.id === emp.id ? emp : e))
        : [...cur.employees, emp],
    });
  },

  deleteEmployee: async (id) => {
    const cur = load();
    return commit({
      ...cur,
      employees: cur.employees.filter((e) => e.id !== id),
    });
  },
};
