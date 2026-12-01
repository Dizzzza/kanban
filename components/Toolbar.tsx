'use client';
// Toolbar: filter controls + progress stats. Filter state lives in the URL.
import { useEffect, useRef, useState } from 'react';
import { LIMITS, PRIORITIES } from '@/lib/constants';
import { collectTags, computeStats, hasActiveFilters, type Filters } from '@/lib/filters';
import type { BoardState } from '@/lib/tasks';
import { useNav } from './useNav';

export function Toolbar({ state, filters }: { state: BoardState | null; filters: Filters }) {
  const nav = useNav();
  const searchRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(filters.q);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  // URL → input (Back/Forward, "Clear filters"), but never while the user is typing.
  useEffect(() => {
    if (document.activeElement !== searchRef.current) setQ(filters.q);
  }, [filters.q]);
  useEffect(() => () => clearTimeout(debounce.current), []);

  const onSearch = (value: string) => {
    setQ(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => nav.setFilter('q', value.trim(), { replace: true }), 200);
  };

  const tags = state ? collectTags(state) : [];
  if (filters.tag && !tags.includes(filters.tag)) tags.push(filters.tag);
  const stats = state ? computeStats(state) : null;

  return (
    <section className="toolbar" aria-label="Filters and progress">
      <div className="toolbar__filters">
        <label className="search">
          <span className="visually-hidden">Filter tasks</span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.68 11.74a6 6 0 1 1 1.06-1.06l3.04 3.04-1.06 1.06zM11 6.5a4.5 4.5 0 1 0-9 0 4.5 4.5 0 0 0 9 0" /></svg>
          <input
            ref={searchRef}
            id="search"
            type="search"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Filter by keyword or #number"
            autoComplete="off"
            maxLength={LIMITS.searchMax}
          />
        </label>
        <select aria-label="Priority filter" value={filters.priority} onChange={(e) => nav.setFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
        </select>
        <select aria-label="Label filter" value={filters.tag} onChange={(e) => nav.setFilter('tag', e.target.value)}>
          <option value="">All labels</option>
          {tags.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select aria-label="Due date filter" value={filters.due} onChange={(e) => nav.setFilter('due', e.target.value)}>
          <option value="">Any due date</option>
          <option value="overdue">Overdue</option>
          <option value="week">Due within 7 days</option>
          <option value="none">No due date</option>
        </select>
        {hasActiveFilters(filters) && (
          <button type="button" className="btn btn--link" onClick={() => { setQ(''); nav.clearFilters(); }}>✕ Clear filters</button>
        )}
      </div>
      <div className="toolbar__right">
        <div className="stats" aria-live="polite">
          {stats && (
            <>
              <span className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.percentDone} aria-label="Done">
                <span className="progress__bar" style={{ width: `${stats.percentDone}%` }} />
              </span>
              <span>{stats.byStatus.done}/{stats.total} done · {stats.percentDone}%</span>
              {stats.overdue > 0 && (
                <button type="button" className="label label--danger" onClick={() => nav.setFilter('due', 'overdue')}>
                  {stats.overdue} overdue
                </button>
              )}
            </>
          )}
        </div>
        <button type="button" className="btn btn--primary" onClick={() => nav.create('todo')}>New task</button>
      </div>
    </section>
  );
}
