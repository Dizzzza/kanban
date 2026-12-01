// Master's extension: advanced filtering whose state lives in the URL query string.
import { LIMITS, PRIORITIES, STATUS_IDS, type Priority, type Status } from './constants';
import type { BoardState, Task } from './tasks';
import { isOverdue, todayISO } from './utils';

export const FILTER_KEYS = ['q', 'priority', 'tag', 'due'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
const DUE_OPTIONS = ['overdue', 'week', 'none'] as const;
type Due = (typeof DUE_OPTIONS)[number];

export interface Filters {
  q: string;
  priority: Priority | '';
  tag: string;
  due: Due | '';
}

type QueryLike = { get(name: string): string | null };

/** Normalizes untrusted query params into a filter object. */
export function parseFilters(query: QueryLike): Filters {
  const priority = query.get('priority');
  const due = query.get('due');
  return {
    q: String(query.get('q') ?? '').trim().toLowerCase().slice(0, LIMITS.searchMax),
    priority: PRIORITIES.includes(priority as Priority) ? (priority as Priority) : '',
    tag: String(query.get('tag') ?? '').trim().toLowerCase(),
    due: DUE_OPTIONS.includes(due as Due) ? (due as Due) : '',
  };
}

/** Returns a query string ("?…" or "") keeping only filter params — filters survive navigation. */
export function filterQueryString(query: QueryLike, overrides: Record<string, string | undefined> = {}): string {
  const params = new URLSearchParams();
  for (const k of FILTER_KEYS) {
    const v = k in overrides ? overrides[k] : query.get(k);
    if (v) params.set(k, v);
  }
  for (const [k, v] of Object.entries(overrides)) {
    if (!FILTER_KEYS.includes(k as FilterKey) && v) params.set(k, v);
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export const hasActiveFilters = (f: Filters) => FILTER_KEYS.some((k) => Boolean(f[k]));

export function matchesFilters(task: Task, f: Filters, today = todayISO()): boolean {
  if (f.priority && task.priority !== f.priority) return false;
  if (f.tag && !task.tags.includes(f.tag)) return false;

  if (f.due === 'overdue' && !isOverdue(task, today)) return false;
  if (f.due === 'none' && task.dueDate) return false;
  if (f.due === 'week') {
    if (!task.dueDate) return false;
    const limit = new Date(`${today}T00:00:00`);
    limit.setDate(limit.getDate() + 7);
    if (new Date(`${task.dueDate}T00:00:00`) > limit) return false;
  }

  if (f.q) {
    const haystack = [task.title, task.description, `#${task.seq}`, ...task.tags].join(' ').toLowerCase();
    return f.q.split(/\s+/).every((term) => haystack.includes(term));
  }
  return true;
}

export const collectTags = (state: BoardState) =>
  [...new Set(Object.values(state.tasks).flatMap((t) => t.tags))].sort();

export function computeStats(state: BoardState, today = todayISO()) {
  const tasks = Object.values(state.tasks);
  const byStatus = Object.fromEntries(STATUS_IDS.map((s) => [s, state.columns[s].length])) as Record<Status, number>;
  const total = tasks.length;
  return {
    total,
    byStatus,
    percentDone: total ? Math.round((byStatus.done / total) * 100) : 0,
    overdue: tasks.filter((t) => isOverdue(t, today)).length,
  };
}
