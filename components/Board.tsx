'use client';
// Board view: columns and cards rendered from state; ‹ › buttons move cards between columns.
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { STATUSES, STATUS_IDS } from '@/lib/constants';
import { matchesFilters, type Filters } from '@/lib/filters';
import type { BoardState, Task } from '@/lib/tasks';
import { cx, formatDate, isOverdue, todayISO } from '@/lib/utils';
import { useBoardContext } from './BoardProvider';
import { useNav } from './useNav';

/** Focusable element of a card (its title link). */
export const cardFocusSelector = (id: string) => `.card[data-task-id="${CSS.escape(id)}"] .card__title`;

export function Board({ state, filters, modalOpen }: { state: BoardState; filters: Filters; modalOpen: boolean }) {
  const { dispatch, focusCardLater, takePendingFocus } = useBoardContext();
  const nav = useNav();
  const boardRef = useRef<HTMLDivElement>(null);
  const today = todayISO();

  // Keep the user's place: focus the card that was just moved / created.
  useEffect(() => {
    if (modalOpen) return;
    const id = takePendingFocus();
    if (id) boardRef.current?.querySelector<HTMLElement>(cardFocusSelector(id))?.focus();
  });

  function move(id: string, deltaColumn: number) {
    const task = state.tasks[id];
    if (!task) return;
    const status = STATUS_IDS[STATUS_IDS.indexOf(task.status) + deltaColumn];
    if (!status) return;
    if (dispatch({ type: 'task/move', id, status })) focusCardLater(id);
  }

  return (
    <div id="board" ref={boardRef} className="board" aria-label="Kanban board">
      {STATUSES.map((status, colIndex) => {
        const all = state.columns[status.id].map((id) => state.tasks[id]);
        const visible = all.filter((t) => matchesFilters(t, filters, today));
        return (
          <section key={status.id} className="column" aria-labelledby={`col-${status.id}`}>
            <header className="column__header">
              <span className={`dot dot--${status.id}`} aria-hidden="true" />
              <h2 id={`col-${status.id}`} className="column__title">{status.title}</h2>
              <span className="counter" aria-label={`${visible.length} tasks shown`}>
                {visible.length === all.length ? all.length : `${visible.length} / ${all.length}`}
              </span>
              <button type="button" className="icon-btn column__add" aria-label={`Add task to ${status.title}`} onClick={() => nav.create(status.id)}>+</button>
            </header>
            <p className="column__hint">{status.hint}</p>
            <ol className="column__list">
              {visible.length === 0 && (
                <li className="column__empty">{all.length === 0 ? 'No tasks yet' : 'No tasks match the filters'}</li>
              )}
              {visible.map((task) => (
                <Card
                  key={task.id}
                  task={task}
                  href={nav.taskHref(task.id)}
                  overdue={isOverdue(task, today)}
                  isFirst={colIndex === 0}
                  isLast={colIndex === STATUSES.length - 1}
                  onMove={(dir) => move(task.id, dir)}
                  onTagClick={(tag) => nav.setFilter('tag', tag)}
                />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

interface CardProps {
  task: Task;
  href: string;
  overdue: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMove: (dir: number) => void;
  onTagClick: (tag: string) => void;
}

function Card({ task, href, overdue, isFirst, isLast, onMove, onTagClick }: CardProps) {
  return (
    <li className="card" data-task-id={task.id}>
      <div className="card__head">
        <span className="card__ref">
          <svg className={`icon icon--${task.status}`} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg>
          #{task.seq}
        </span>
        <span className="card__moves">
          <button type="button" className="icon-btn" disabled={isFirst} aria-label="Move to previous column" onClick={() => onMove(-1)}>‹</button>
          <button type="button" className="icon-btn" disabled={isLast} aria-label="Move to next column" onClick={() => onMove(1)}>›</button>
        </span>
      </div>
      <Link className="card__title" href={href} scroll={false}>{task.title}</Link>
      <div className="card__labels">
        <span className={`label label--${task.priority}`} title="Priority">{task.priority}</span>
        {task.tags.map((t) => (
          <button key={t} type="button" className="label label--tag" title={`Filter by ${t}`} onClick={() => onTagClick(t)}>{t}</button>
        ))}
      </div>
      {task.dueDate && (
        <div className="card__meta">
          <span className={cx('card__due', overdue && 'is-overdue')} title="Due date">
            {overdue ? 'Overdue · ' : 'Due '}{formatDate(task.dueDate)}
          </span>
        </div>
      )}
    </li>
  );
}
