// Small framework-free helpers.
import type { Task } from './tasks';

export const createId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Local date as YYYY-MM-DD (no timezone shift). */
export const todayISO = (date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const addDays = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return todayISO(d);
};

export const isOverdue = (task: Pick<Task, 'dueDate' | 'status'>, today = todayISO()): boolean =>
  Boolean(task.dueDate) && task.status !== 'done' && task.dueDate < today;

export const formatDate = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');
