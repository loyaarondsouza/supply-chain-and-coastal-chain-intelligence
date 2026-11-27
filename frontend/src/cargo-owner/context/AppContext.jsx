import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { cargoApi } from '../services/cargoApi';
import { createInitialState } from '../data/mock';
import { tick } from '../services/simulation';
import { uid } from '../utils/format';
import { PENDING } from '../data/constants';
import { toTons } from '../utils/pricing';

const Ctx = createContext(null);
const iso = () => new Date().toISOString();

function reducer(state, a) {
  switch (a.type) {
    case 'HYDRATE': return a.state;
    case 'CARGO_ADD': return { ...state, cargo: [a.cargo, ...state.cargo] };
    case 'CARGO_UPDATE': return { ...state, cargo: state.cargo.map((c) => (c.id === a.id ? { ...c, ...a.data } : c)) };
    case 'CARGO_DELETE': return { ...state, cargo: state.cargo.filter((c) => c.id !== a.id) };
    case 'REQ_ADD': return {
      ...state, requests: [a.request, ...state.requests],
      cargo: a.request.status === 'Submitted' ? state.cargo.map((c) => (c.id === a.request.cargoId && c.status === 'Registered' ? { ...c, status: 'Awaiting transport' } : c)) : state.cargo,
      notifications: a.request.status === 'Submitted' ? [{ id: uid('N'), type: 'request', title: `Request ${a.request.id} submitted`, body: 'Sent to shipping companies for review.', at: iso(), read: false, link: '/requests' }, ...state.notifications] : state.notifications,
    };
    case 'REQ_STATUS': return {
      ...state,
      requests: state.requests.map((r) => (r.id === a.id ? { ...r, status: a.status, statusAt: Date.now(), history: [...r.history, { status: a.status, at: iso() }] } : r)),
    };
    case 'NOTE_READ': return { ...state, notifications: state.notifications.map((n) => (n.id === a.id ? { ...n, read: a.read ?? true } : n)) };
    case 'NOTE_ALL': return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) };
    case 'COMPANY_SAVE': return { ...state, company: { ...state.company, ...a.data } };
    case 'EMP_SAVE': return { ...state, employees: state.employees.some((e) => e.id === a.emp.id) ? state.employees.map((e) => (e.id === a.emp.id ? a.emp : e)) : [...state.employees, a.emp] };
    case 'EMP_DELETE': return { ...state, employees: state.employees.filter((e) => e.id !== a.id) };
    case 'TICK': return tick(state, a.now);
    case 'RESET': return a.state;
    default: return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, createInitialState);

  useEffect(() => {
    let active = true;
    cargoApi.getSnapshot().then(({ state: next }) => {
      if (active) dispatch({ type: 'HYDRATE', state: next });
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      cargoApi.tick(Date.now()).then(({ state: next }) => dispatch({ type: 'HYDRATE', state: next }));
    }, 3000);
    return () => clearInterval(t);
  }, []);

  const user = state.employees.find((e) => e.id === state.currentUserId) ?? state.employees[0];
  const can = useCallback((action) => {
    if (user?.role === 'Admin') return true;
    if (user?.role === 'Cargo Manager') return action !== 'manage-users';
    return false;
  }, [user]);

  const actions = useMemo(() => ({
    addCargo: (data) => {
      const cargo = { ...data, id: `CG-${1000 + Math.floor(Math.random() * 9000)}`, status: 'Registered', createdAt: iso() };
      dispatch({ type: 'CARGO_ADD', cargo });
      cargoApi.addCargo(cargo);
      return cargo;
    },
    updateCargo: (id, data) => {
      dispatch({ type: 'CARGO_UPDATE', id, data });
      cargoApi.updateCargo(id, data);
    },
    deleteCargo: (id) => {
      if (state.requests.some((r) => r.cargoId === id && [...PENDING, 'Accepted'].includes(r.status))) return { ok: false, error: 'This cargo has an open transportation request. Cancel the request first.' };
      if (state.shipments.some((s) => s.cargoId === id && s.status !== 'Delivered')) return { ok: false, error: 'This cargo is on an active shipment and cannot be deleted.' };
      dispatch({ type: 'CARGO_DELETE', id });
      cargoApi.deleteCargo(id);
      return { ok: true };
    },
    createRequest: (data, submit) => {
      const request = { ...data, id: uid('RQ'), status: submit ? 'Submitted' : 'Draft', statusAt: Date.now(), createdAt: iso(), reason: '', estTons: toTons(data.quantity, data.unit), history: [{ status: 'Draft', at: iso() }, ...(submit ? [{ status: 'Submitted', at: iso() }] : [])] };
      dispatch({ type: 'REQ_ADD', request });
      cargoApi.createRequest(request);
      return request;
    },
    submitRequest: (id) => {
      dispatch({ type: 'REQ_STATUS', id, status: 'Submitted' });
      cargoApi.setRequestStatus(id, 'Submitted');
    },
    cancelRequest: (id) => {
      dispatch({ type: 'REQ_STATUS', id, status: 'Cancelled' });
      cargoApi.setRequestStatus(id, 'Cancelled');
    },
    markRead: (id, read = true) => {
      dispatch({ type: 'NOTE_READ', id, read });
      cargoApi.markRead(id, read);
    },
    markAllRead: () => {
      dispatch({ type: 'NOTE_ALL' });
      cargoApi.markAllRead();
    },
    saveCompany: (data) => {
      dispatch({ type: 'COMPANY_SAVE', data });
      cargoApi.saveCompany(data);
    },
    saveEmployee: (emp) => {
      dispatch({ type: 'EMP_SAVE', emp });
      cargoApi.saveEmployee(emp);
    },
    deleteEmployee: (id) => {
      dispatch({ type: 'EMP_DELETE', id });
      cargoApi.deleteEmployee(id);
    },
    resetDemo: () => {
      cargoApi.reset().then(({ state: next }) => dispatch({ type: 'RESET', state: next }));
    },
  }), [state.requests, state.shipments]);

  return <Ctx.Provider value={{ ...state, user, can, ...actions }}>{children}</Ctx.Provider>;
}
export const useApp = () => useContext(Ctx);
