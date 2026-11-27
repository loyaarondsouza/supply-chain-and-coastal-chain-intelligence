import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { MANAGED_PORTS, portById } from '../data/ports.js';
import { portApi } from '../services/portApi.js';

const PortContext = createContext(null);
const SessionContext = createContext(null);

export const usePort = () => useContext(PortContext);
export const useSession = () => useContext(SessionContext);

const DEFAULT_SETTINGS = {
  simulate: false,
  interval: 5,
  storageThreshold: 85,
};

const DEFAULT_USER = {
  name: 'Duty Harbour Master',
  role: 'Port Authority operations',
  email: 'operations@port.example',
};

export function PortProvider({ children }) {
  const [db, setDb] = useState(null);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Temporary in-memory state
  const [portId, setPortId] = useState('chennai');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [user, setUser] = useState(DEFAULT_USER);
  const [signedIn, setSignedIn] = useState(true);

  const warned = useRef(false);

  const notify = useCallback((message, tone = 'good') => {
    const id = Math.random();

    setToasts((t) => [...t.slice(-2), { id, message, tone }]);

    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 4500);
  }, []);

  // Apply updated data returned by portApi
  const apply = useCallback(({ db: next }) => {
    setDb(next);
  }, []);

  // Load initial dummy data
  const load = useCallback(async () => {
    try {
      setError(null);
      const result = await portApi.getSnapshot();
      setDb(result.db);
    } catch (e) {
      setError(e.message || 'Unable to load port data');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Execute port data operations
  const run = useCallback(
    async (action, payload, success) => {
      try {
        const result = await portApi[action](payload);
        apply(result);

        if (success) {
          notify(success);
        }
      } catch (e) {
        throw e;
      }
    },
    [apply, notify],
  );

  // Restore original dummy data
  const reset = useCallback(async () => {
    try {
      const result = await portApi.reset();
      apply(result);
      setError(null);
      notify('Sample data restored');
    } catch (e) {
      setError(e.message || 'Unable to reset data');
    }
  }, [apply, notify]);

  // Optional dummy data simulation
  useEffect(() => {
    if (!db || !signedIn || !settings.simulate) {
      return undefined;
    }

    const timer = setInterval(() => {
      portApi
        .simulate()
        .then(apply)
        .catch((e) => setError(e.message));
    }, settings.interval * 1000);

    return () => clearInterval(timer);
  }, [db, signedIn, settings.simulate, settings.interval, apply]);

  const validPortId = MANAGED_PORTS.some((p) => p.id === portId)
    ? portId
    : 'chennai';

  const value = useMemo(
    () => ({
      db,
      error,
      load,
      reset,
      run,
      notify,
      toasts,
      portId: validPortId,
      port: portById(validPortId),
      setPortId,
      settings,
      setSettings,
    }),
    [
      db,
      error,
      load,
      reset,
      run,
      notify,
      toasts,
      validPortId,
      settings,
    ],
  );

  const session = useMemo(
    () => ({
      user,
      setUser,
      signedIn,
      setSignedIn,
    }),
    [user, signedIn],
  );

  return (
    <SessionContext.Provider value={session}>
      <PortContext.Provider value={value}>
        {children}
      </PortContext.Provider>
    </SessionContext.Provider>
  );
}