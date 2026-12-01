// Observable store: single source of truth + bounded undo history.
// Framework-agnostic; React reads it through useSyncExternalStore.
import { reducer, type Action, type BoardState } from './tasks';

export function createStore(initialState: BoardState | null, { historyLimit = 20 } = {}) {
  let state = initialState;
  let past: BoardState[] = [];
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((fn) => fn());

  return {
    getState: () => state,

    /** Sets state without recording history (initial load, sync from another tab). */
    hydrate(next: BoardState) {
      state = next;
      past = [];
      notify();
    },

    /** Applies an action. Throws on invalid actions (e.g. unknown id) so the UI can report it. */
    dispatch(action: Action) {
      if (!state) throw new Error('Board is not loaded yet.');
      const next = reducer(state, action);
      if (next === state) return state;
      past.push(state);
      if (past.length > historyLimit) past.shift();
      state = next;
      notify();
      return state;
    },

    undo() {
      const prev = past.pop();
      if (!prev) return false;
      state = prev;
      notify();
      return true;
    },

    canUndo: () => past.length > 0,

    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
  };
}

export type Store = ReturnType<typeof createStore>;
