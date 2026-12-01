'use client';
// Composition root for data: store ⇄ localStorage, cross-tab sync, safe dispatch, focus queue.
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode,
} from 'react';
import { createSeedState } from '@/lib/seed';
import { createStorage } from '@/lib/storage';
import { createStore, type Store } from '@/lib/store';
import { TaskNotFoundError, type Action, type BoardState } from '@/lib/tasks';
import { useToast } from './ToastProvider';

interface BoardContextValue {
  store: Store;
  /** Dispatches an action; errors are reported as toasts. Returns true on success. */
  dispatch: (action: Action) => boolean;
  undo: () => void;
  /** Ask the board to focus a card after the next render (keyboard users keep their place). */
  focusCardLater: (id: string) => void;
  takePendingFocus: () => string | null;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export function useBoardContext() {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoard must be used inside <BoardProvider>');
  return ctx;
}

/** Current board state, or null while it is being loaded from localStorage. */
export function useBoardState(): BoardState | null {
  const { store } = useBoardContext();
  return useSyncExternalStore(store.subscribe, store.getState, () => null);
}

export function BoardProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [store] = useState(() => createStore(null));
  const [storage] = useState(() => (typeof window === 'undefined' ? null : createStorage()));
  const pendingFocus = useRef<string | null>(null);

  // Load once on the client (localStorage does not exist on the server).
  useEffect(() => {
    if (!storage) return;
    const { state: saved, error } = storage.load();
    store.hydrate(saved ?? createSeedState());
    if (error) toast(error, { type: 'error' });
    if (!saved) storage.save(store.getState()!);

    let skipNextSave = false; // set when the change came from storage itself
    const unsubscribe = store.subscribe(() => {
      if (skipNextSave) { skipNextSave = false; return; }
      const state = store.getState();
      if (state && !storage.save(state)) toast('Could not save to localStorage — changes will be lost on reload.', { type: 'error' });
    });

    // Sync between tabs: another tab saved the board.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== storage.key) return;
      const { state } = storage.load();
      if (state) { skipNextSave = true; store.hydrate(state); }
    };
    const onError = (e: ErrorEvent) => toast(`Unexpected error: ${e.message}`, { type: 'error' });
    const onRejection = (e: PromiseRejectionEvent) => toast(`Unexpected error: ${e.reason?.message ?? e.reason}`, { type: 'error' });
    window.addEventListener('storage', onStorage);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);

    // Debug handle for DevTools (documented in README).
    (window as unknown as { __kanban: unknown }).__kanban = { store, storage };

    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [store, storage, toast]);

  const dispatch = useCallback((action: Action) => {
    try {
      store.dispatch(action);
      return true;
    } catch (err) {
      console.error(err);
      toast(err instanceof TaskNotFoundError ? 'This task no longer exists.' : `Something went wrong: ${(err as Error).message}`, { type: 'error' });
      return false;
    }
  }, [store, toast]);

  const undo = useCallback(() => {
    if (store.undo()) toast('Change undone');
  }, [store, toast]);

  const value = useMemo<BoardContextValue>(() => ({
    store,
    dispatch,
    undo,
    focusCardLater: (id) => { pendingFocus.current = id; },
    takePendingFocus: () => { const id = pendingFocus.current; pendingFocus.current = null; return id; },
  }), [store, dispatch, undo]);

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}
