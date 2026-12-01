// Input validation and persisted-state integrity checks (pure, testable in Node).
import { LIMITS, PRIORITIES, STATE_VERSION, STATUS_IDS, type Priority, type Status } from './constants';
import type { BoardState, TaskInput } from './tasks';

const TAG_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}-]*$/u;

export type FieldErrors = Partial<Record<keyof TaskInput, string>>;

/** Accepts "a, b, c" or ["a","b"] and returns normalized, unique, lowercase tags. */
export function parseTags(raw: unknown): { tags: string[]; error: string | null } {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
  const tags = [...new Set(list.map((t) => String(t).trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean))];

  if (tags.length > LIMITS.tagsMax) return { tags, error: `Use at most ${LIMITS.tagsMax} labels.` };
  const tooLong = tags.find((t) => t.length > LIMITS.tagMax);
  if (tooLong) return { tags, error: `Label "${tooLong}" is longer than ${LIMITS.tagMax} characters.` };
  const invalid = tags.find((t) => !TAG_PATTERN.test(t));
  if (invalid) return { tags, error: `Label "${invalid}" may contain only letters, digits and hyphens.` };
  return { tags, error: null };
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Validates raw form input. */
export function validateTask(input: Record<string, unknown> = {}): { valid: boolean; errors: FieldErrors; value: TaskInput } {
  const errors: FieldErrors = {};

  const title = String(input.title ?? '').trim().replace(/\s+/g, ' ');
  if (!title) errors.title = 'Title is required.';
  else if (title.length < LIMITS.titleMin) errors.title = `Title must be at least ${LIMITS.titleMin} characters.`;
  else if (title.length > LIMITS.titleMax) errors.title = `Title must be at most ${LIMITS.titleMax} characters.`;

  const description = String(input.description ?? '').trim();
  if (description.length > LIMITS.descriptionMax) {
    errors.description = `Description must be at most ${LIMITS.descriptionMax} characters.`;
  }

  const status = (input.status || 'todo') as Status;
  if (!STATUS_IDS.includes(status)) errors.status = 'Unknown column.';

  const priority = (input.priority || 'medium') as Priority;
  if (!PRIORITIES.includes(priority)) errors.priority = 'Unknown priority.';

  const { tags, error: tagError } = parseTags(input.tags);
  if (tagError) errors.tags = tagError;

  const dueDate = String(input.dueDate ?? '').trim();
  if (dueDate && !isValidISODate(dueDate)) errors.dueDate = 'Enter a valid date (YYYY-MM-DD).';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { title, description, status, priority, tags, dueDate },
  };
}

/** Structural check for data loaded from localStorage. */
export function isValidState(data: unknown): data is BoardState {
  const d = data as BoardState | null;
  if (!d || typeof d !== 'object' || d.version !== STATE_VERSION) return false;
  if (!d.tasks || typeof d.tasks !== 'object' || !d.columns) return false;
  if (!Number.isInteger(d.nextSeq)) return false;

  const seen = new Set<string>();
  for (const status of STATUS_IDS) {
    const ids = d.columns[status];
    if (!Array.isArray(ids)) return false;
    for (const id of ids) {
      const task = d.tasks[id];
      if (!task || seen.has(id) || task.status !== status || typeof task.title !== 'string') return false;
      if (!Array.isArray(task.tags)) return false;
      seen.add(id);
    }
  }
  return seen.size === Object.keys(d.tasks).length;
}
