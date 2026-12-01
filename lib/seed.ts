// Demo content for the first launch (used only when localStorage is empty).
import type { Priority, Status } from './constants';
import { addTask, createEmptyState, type BoardState } from './tasks';
import { addDays, createId, todayISO } from './utils';

const SEED: Array<[string, string, Status, Priority, string[], number]> = [
  ['Define research questions RQ1–RQ3', 'Narrow the thesis scope and agree on questions with the supervisor.', 'done', 'high', ['thesis', 'planning'], -20],
  ['Literature review: 30 core papers', 'Search Scopus / IEEE Xplore, build a Zotero collection, write 1-paragraph summaries.', 'progress', 'high', ['literature'], 5],
  ['Draft Chapter 2 — Related Work', 'Group papers by approach, highlight the research gap.', 'todo', 'medium', ['thesis', 'writing'], 14],
  ['Collect experiment dataset', 'Export raw data, document collection procedure and licence.', 'progress', 'high', ['data'], -2],
  ['Set up reproducible environment', 'Docker image + requirements.txt, pin library versions.', 'done', 'medium', ['code'], -10],
  ['Run baseline experiments', 'Three baselines × 5 seeds; log metrics to CSV.', 'todo', 'high', ['code', 'experiments'], 21],
  ['Prepare progress report for supervisor', 'Slides: progress, blockers, next steps.', 'todo', 'low', ['meeting'], 3],
  ['Ethics form submission', '', 'done', 'low', ['admin'], -30],
];

export function createSeedState(today = todayISO()): BoardState {
  return SEED.reduce(
    (state, [title, description, status, priority, tags, dueOffset]) =>
      addTask(state, {
        id: createId(),
        now: new Date().toISOString(),
        data: { title, description, status, priority, tags, dueDate: addDays(today, dueOffset) },
      }),
    createEmptyState(),
  );
}
