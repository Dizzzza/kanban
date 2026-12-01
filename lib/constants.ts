// Domain constants shared by state, validation and views.

export const STATUSES = [
  { id: 'todo', title: 'To Do', hint: 'Tasks not started yet' },
  { id: 'progress', title: 'In Progress', hint: 'Tasks being worked on' },
  { id: 'done', title: 'Done', hint: 'Finished tasks' },
] as const;

export type Status = (typeof STATUSES)[number]['id'];
export const STATUS_IDS: readonly Status[] = STATUSES.map((s) => s.id);

export const PRIORITIES = ['high', 'medium', 'low'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const LIMITS = Object.freeze({
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 2000,
  tagsMax: 5,
  tagMax: 24,
  searchMax: 100,
});

export const STORAGE_KEY = 'kanban-research-board:v1';
export const STATE_VERSION = 1;

export const statusTitle = (id: string) => STATUSES.find((s) => s.id === id)?.title ?? id;
export const isStatus = (v: unknown): v is Status => STATUS_IDS.includes(v as Status);
