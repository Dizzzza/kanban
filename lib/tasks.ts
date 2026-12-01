// Business logic: pure, immutable state transitions + reducer.
import { STATE_VERSION, STATUS_IDS, type Priority, type Status } from './constants';

export interface Task {
  id: string;
  seq: number;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  tags: string[];
  dueDate: string; // YYYY-MM-DD or ''
  createdAt: string;
  updatedAt: string;
}

export type TaskInput = Pick<Task, 'title' | 'description' | 'status' | 'priority' | 'tags' | 'dueDate'>;

export interface BoardState {
  version: number;
  nextSeq: number;
  tasks: Record<string, Task>;
  columns: Record<Status, string[]>;
}

export type Action =
  | { type: 'task/add'; id: string; data: TaskInput; now?: string }
  | { type: 'task/update'; id: string; data: TaskInput; now?: string }
  | { type: 'task/delete'; id: string; now?: string }
  | { type: 'task/move'; id: string; status: Status; index?: number; now?: string }
  | { type: 'board/reset'; state?: BoardState; now?: string };

export class TaskNotFoundError extends Error {
  taskId: string;
  constructor(id: string) {
    super(`Task "${id}" does not exist.`);
    this.name = 'TaskNotFoundError';
    this.taskId = id;
  }
}

export const createEmptyState = (): BoardState => ({
  version: STATE_VERSION,
  nextSeq: 1,
  tasks: {},
  columns: Object.fromEntries(STATUS_IDS.map((s) => [s, []])) as unknown as Record<Status, string[]>,
});

const requireTask = (state: BoardState, id: string) => {
  const task = state.tasks[id];
  if (!task) throw new TaskNotFoundError(id);
  return task;
};

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

export function addTask(state: BoardState, { id, data, now }: { id: string; data: TaskInput; now: string }): BoardState {
  const task: Task = { id, seq: state.nextSeq, ...data, createdAt: now, updatedAt: now };
  return {
    ...state,
    nextSeq: state.nextSeq + 1,
    tasks: { ...state.tasks, [id]: task },
    columns: { ...state.columns, [task.status]: [...state.columns[task.status], id] },
  };
}

export function updateTask(state: BoardState, { id, data, now }: { id: string; data: TaskInput; now: string }): BoardState {
  const prev = requireTask(state, id);
  const next: Task = { ...prev, ...data, id, seq: prev.seq, createdAt: prev.createdAt, updatedAt: now };
  let columns = state.columns;
  if (next.status !== prev.status) {
    columns = {
      ...columns,
      [prev.status]: columns[prev.status].filter((x) => x !== id),
      [next.status]: [...columns[next.status], id],
    };
  }
  return { ...state, tasks: { ...state.tasks, [id]: next }, columns };
}

export function deleteTask(state: BoardState, { id }: { id: string }): BoardState {
  const task = requireTask(state, id);
  const { [id]: _removed, ...tasks } = state.tasks;
  return {
    ...state,
    tasks,
    columns: { ...state.columns, [task.status]: state.columns[task.status].filter((x) => x !== id) },
  };
}

/**
 * Moves a task to `status` at `index`. The index is interpreted in the target
 * column *after* the task has been removed from its source column.
 */
export function moveTask(
  state: BoardState,
  { id, status, index = Infinity, now }: { id: string; status: Status; index?: number; now: string },
): BoardState {
  const task = requireTask(state, id);
  if (!STATUS_IDS.includes(status)) throw new Error(`Unknown column "${status}".`);

  const without = { ...state.columns, [task.status]: state.columns[task.status].filter((x) => x !== id) };
  const target = [...without[status]];
  const at = clamp(Number.isFinite(index) ? index : target.length, 0, target.length);

  if (task.status === status && state.columns[status].indexOf(id) === at) return state; // no-op
  target.splice(at, 0, id);

  const tasks = task.status === status ? state.tasks : { ...state.tasks, [id]: { ...task, status, updatedAt: now } };
  return { ...state, tasks, columns: { ...without, [status]: target } };
}

export function reducer(state: BoardState, action: Action): BoardState {
  const now = action.now ?? new Date().toISOString();
  switch (action.type) {
    case 'task/add': return addTask(state, { ...action, now });
    case 'task/update': return updateTask(state, { ...action, now });
    case 'task/delete': return deleteTask(state, action);
    case 'task/move': return moveTask(state, { ...action, now });
    case 'board/reset': return action.state ?? createEmptyState();
    default: return state;
  }
}
