import { STORAGE_KEY } from './constants';
import type { BoardState } from './tasks';
import { isValidState } from './validation';

export function createStorage(backend: Storage | undefined = globalThis.localStorage, key = STORAGE_KEY) {
  return {
    key,

    load(): { state: BoardState | null; error: string | null } {
      let raw: string | null | undefined;
      try {
        raw = backend?.getItem(key);
      } catch (err) {
        return { state: null, error: `Storage is not available (${(err as Error).message}).` };
      }
      if (raw == null) return { state: null, error: null };

      try {
        const data: unknown = JSON.parse(raw);
        if (isValidState(data)) return { state: data, error: null };
        throw new Error('structure check failed');
      } catch (err) {
        try { backend?.setItem(`${key}:corrupt-backup`, raw); } catch { }
        return { state: null, error: `Saved board was corrupted (${(err as Error).message}); a backup was kept and the board was reset.` };
      }
    },

    save(state: BoardState): boolean {
      try {
        backend?.setItem(key, JSON.stringify(state));
        return true;
      } catch (err) {
        console.error('[storage] save failed', err);
        return false;
      }
    },

    clear() {
      try { backend?.removeItem(key); } catch { }
    },
  };
}

export type BoardStorage = ReturnType<typeof createStorage>;
