/** In-memory store helper (no browser storage). */
const memoryStore = new Map();

export const readJson = (key) => {
  return memoryStore.has(key) ? memoryStore.get(key) : null;
};

export const writeJson = (key, value) => {
  memoryStore.set(key, value);
  return true;
};

export const readPref = (key, fallback) => {
  const value = readJson(key);
  return value ?? fallback;
};
