// Legacy wrapper kept for compatibility; delegates to in-memory state (no localStorage).
import { createInitialState } from '../data/mock';

let memoryState = null;

export function loadState() {
  if (!memoryState) memoryState = createInitialState();
  return memoryState;
}

export function saveState(state) {
  memoryState = state;
}

export function resetState() {
  memoryState = createInitialState();
  return memoryState;
}
