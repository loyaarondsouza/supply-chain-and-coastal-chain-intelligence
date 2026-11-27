// Single swap point: replace method bodies with fetch() calls to FastAPI later.
import { vessels, voyages } from '../data/vessels'
import { company, employees, perms } from '../data/company'
import { requests } from '../data/requests'

const store = {
  vessels: [...vessels],
  voyages: [...voyages],
  requests: [...requests],
  cargo: {},
  berths: [],
  company: { ...company },
  employees: [...employees],
  perms: { ...perms },
  notices: [],
  progress: { 'VY-1042': 0.45 },
  acknowledgedRisks: [],
  selectedRoute: null,
}

const syncVessel = (name, voyage, status) => {
  store.vessels = store.vessels.map((x) => (x.name === name ? { ...x, voyage, status } : x))
}

const wait = (v) => new Promise((r) => setTimeout(() => r(v), 250))

export const shippingApi = {
  getVessels: () => wait(store.vessels),
  saveVessel: async (v) => {
    store.vessels = v.id
      ? store.vessels.map((x) => (x.id === v.id ? v : x))
      : [...store.vessels, { ...v, id: 'v' + Date.now(), voyage: null, location: v.location || 'Unassigned' }]
    return wait(store.vessels)
  },
  setVesselActive: async (id, active) => {
    store.vessels = store.vessels.map((x) => (x.id === id ? { ...x, active } : x))
    return wait(store.vessels)
  },

  getVoyages: () => wait(store.voyages),
  createVoyage: async (v) => {
    const id = 'VY-' + Date.now().toString().slice(-5)
    store.voyages = [{ ...v, id, status: 'Planned' }, ...store.voyages]
    syncVessel(v.vessel, id, 'Assigned')
    return wait(id)
  },
  setVoyageStatus: async (id, status) => {
    const cur = store.voyages.find((x) => x.id === id)
    store.voyages = store.voyages.map((x) =>
      x.id === id
        ? { ...x, status, ...(status === 'Arrived' && !x.actualArrival ? { actualArrival: new Date().toISOString().slice(0, 10) } : {}) }
        : x
    )
    if (cur) {
      const done = ['Completed', 'Cancelled'].includes(status)
      syncVessel(cur.vessel, done ? null : id, done ? 'Available' : ['In transit', 'Docked'].includes(status) ? status : 'Assigned')
    }
    const map = { Loading: 'Loading', 'In transit': 'In transit', Unloading: 'Unloading', Completed: 'Delivered' }
    const at = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const nextCargo = { ...store.cargo }
    Object.keys(nextCargo)
      .filter((k) => nextCargo[k].voyageId === id)
      .forEach((k) => {
        const c = nextCargo[k]
        nextCargo[k] = {
          ...c,
          ...(map[status] ? { cargoStatus: map[status], ...(status === 'Completed' ? { progress: 100 } : {}) } : {}),
          events: [{ at, text: `Voyage ${id}: ${status}` }, ...(c.events || [])],
        }
      })
    store.cargo = nextCargo
    return wait(true)
  },

  getRequests: () => wait(store.requests),
  decideRequest: async (id, status, vessel = null) => {
    store.requests = store.requests.map((x) => (x.id === id ? { ...x, status, vessel } : x))
    return wait(store.requests)
  },

  getCargo: async () => {
    return wait(
      store.requests
        .filter((r) => r.status === 'Accepted')
        .map((r) => ({ ...r, cargoStatus: 'Awaiting loading', progress: 0, events: [], ...store.cargo[r.id] }))
    )
  },
  updateCargo: async (id, patch, note) => {
    const cur = store.cargo[id] || { cargoStatus: 'Awaiting loading', progress: 0, events: [] }
    const events = note ? [{ at: new Date().toISOString().slice(0, 16).replace('T', ' '), text: note }, ...cur.events] : cur.events
    store.cargo = { ...store.cargo, [id]: { ...cur, ...patch, events } }
    return wait(true)
  },

  getBerths: async () => {
    const n = Date.now()
    store.berths = store.berths.map((b) => {
      if (b.status !== 'Pending' || n - b.created < 5000) return b
      const k = parseInt(b.id.slice(-2), 10) % 4
      return k ? { ...b, status: 'Approved', berth: 'Berth ' + (1 + k * 2) } : { ...b, status: 'Rejected', note: 'No berth free at that time' }
    })
    return store.berths
  },
  requestBerth: async (b) => {
    store.berths = [{ ...b, id: 'BR-' + Date.now().toString().slice(-5), created: Date.now(), status: 'Pending', berth: null }, ...store.berths]
    return wait(store.berths)
  },
  updateBerth: async (id, patch) => {
    store.berths = store.berths.map((b) => (b.id === id ? { ...b, ...patch } : b))
    return wait(store.berths)
  },

  getCompany: () => wait(store.company),
  saveCompany: (c) => {
    store.company = { ...c }
    return wait(store.company)
  },

  getEmployees: () => wait(store.employees),
  saveEmployee: (e) => {
    store.employees = e.id
      ? store.employees.map((x) => (x.id === e.id ? e : x))
      : [...store.employees, { ...e, id: 'e' + Date.now() }]
    return wait(store.employees)
  },
  removeEmployee: (id) => {
    store.employees = store.employees.filter((x) => x.id !== id)
    return wait(store.employees)
  },

  getPerms: () => wait(store.perms),
  savePerms: (p) => {
    store.perms = { ...p }
    return wait(store.perms)
  },

  getNotices: () => wait(store.notices),
  notifyOwners: async (voyageId, text) => {
    const mine = (await shippingApi.getCargo()).filter((c) => c.voyageId === voyageId)
    for (const c of mine) await shippingApi.updateCargo(c.id, {}, `Delay notice sent to ${c.owner}: ${text}`)
    store.notices = [{ id: Date.now(), text: `${voyageId}: ${mine.length} cargo owner(s) notified. ${text}` }, ...store.notices]
    return mine.length
  },

  getProgress: () => wait({ ...store.progress }),
  saveProgress: async (progress) => {
    store.progress = { ...progress }
    return store.progress
  },

  getAcknowledgedRisks: () => wait([...store.acknowledgedRisks]),
  acknowledgeRisk: async (id) => {
    if (!store.acknowledgedRisks.includes(id)) {
      store.acknowledgedRisks = [...store.acknowledgedRisks, id]
    }
    return wait([...store.acknowledgedRisks])
  },

  getSelectedRoute: () => wait(store.selectedRoute),
  saveSelectedRoute: async (selection) => {
    store.selectedRoute = selection
    return wait(store.selectedRoute)
  },
}
