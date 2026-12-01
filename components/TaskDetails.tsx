'use client';
// Task Details dialog: status change, edit, two-step delete with Undo.
import { Fragment, useState } from 'react';
import { STATUSES, isStatus, statusTitle } from '@/lib/constants';
import type { Task } from '@/lib/tasks';
import { cx, formatDate, isOverdue } from '@/lib/utils';
import { useBoardContext } from './BoardProvider';
import { Modal } from './Modal';
import { useToast } from './ToastProvider';
import { useNav } from './useNav';

export function TaskDetails({ task }: { task: Task }) {
  const { dispatch, undo } = useBoardContext();
  const toast = useToast();
  const nav = useNav();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const overdue = isOverdue(task);

  const onDelete = () => {
    if (!confirmDelete) { setConfirmDelete(true); return; } // two-step confirmation, no blocking confirm()
    if (!dispatch({ type: 'task/delete', id: task.id })) return;
    nav.board();
    toast(`Deleted “${task.title}”`, { action: { label: 'Undo', onClick: undo } });
  };

  return (
    <Modal title={<>{task.title} <span className="muted">#{task.seq}</span></>} wide returnFocusTaskId={task.id}>
      <div className="dialog__body details">
        <div className="details__main">
          <p className="details__state">
            <span className={`state state--${task.status}`}>{statusTitle(task.status)}</span>
            <span className="muted">opened {formatDate(task.createdAt)} · updated {formatDate(task.updatedAt)}</span>
          </p>
          <div className="details__description">
            {task.description || <span className="muted">No description provided.</span>}
          </div>
        </div>
        <aside className="details__side">
          <div className="side-block">
            <label className="side-block__title" htmlFor="d-status">Status</label>
            <select
              id="d-status"
              value={task.status}
              onChange={(e) => {
                const status = e.target.value;
                if (isStatus(status) && dispatch({ type: 'task/move', id: task.id, status })) toast('Status changed', { type: 'success' });
              }}
            >
              {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </div>
          <div className="side-block">
            <h3 className="side-block__title">Priority</h3>
            <span className={`label label--${task.priority}`}>{task.priority}</span>
          </div>
          <div className="side-block">
            <h3 className="side-block__title">Labels</h3>
            {task.tags.length
              ? task.tags.map((t) => <Fragment key={t}><span className="label label--tag">{t}</span>{' '}</Fragment>)
              : <span className="muted">None yet</span>}
          </div>
          <div className="side-block">
            <h3 className="side-block__title">Due date</h3>
            {task.dueDate
              ? <span className={cx(overdue && 'text-danger')}>{formatDate(task.dueDate)}{overdue && ' (overdue)'}</span>
              : <span className="muted">No date</span>}
          </div>
        </aside>
        <footer className="dialog__footer dialog__footer--split">
          <button type="button" className={cx('btn', 'btn--danger-outline', confirmDelete && 'btn--danger')} onClick={onDelete}>
            {confirmDelete ? 'Click again to delete' : 'Delete task'}
          </button>
          <div>
            <button type="button" className="btn" onClick={() => nav.board()}>Close</button>
            <button type="button" className="btn btn--primary" autoFocus onClick={() => nav.edit(task.id)}>Edit</button>
          </div>
        </footer>
      </div>
    </Modal>
  );
}
