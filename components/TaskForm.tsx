'use client';
// Add Task / Edit Task dialog. Validation errors are shown in place; input is preserved.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { LIMITS, PRIORITIES, STATUSES, isStatus } from '@/lib/constants';
import type { Task } from '@/lib/tasks';
import { createId, cx } from '@/lib/utils';
import { validateTask, type FieldErrors } from '@/lib/validation';
import { useBoardContext } from './BoardProvider';
import { Modal } from './Modal';
import { useToast } from './ToastProvider';
import { useNav } from './useNav';

type FieldName = keyof FieldErrors;

export function TaskForm({ mode, task, defaultStatus }: { mode: 'new' | 'edit'; task?: Task; defaultStatus?: string | null }) {
  const { dispatch, focusCardLater } = useBoardContext();
  const toast = useToast();
  const nav = useNav();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitCount, setSubmitCount] = useState(0);
  const isEdit = mode === 'edit' && task;

  const t = {
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? (isStatus(defaultStatus) ? defaultStatus : 'todo'),
    priority: task?.priority ?? 'medium',
    dueDate: task?.dueDate ?? '',
    tags: task?.tags.join(', ') ?? '',
  };

  // After a failed submit, move focus to the first invalid field.
  useEffect(() => {
    if (submitCount) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitCount]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { valid, errors: errs, value } = validateTask(Object.fromEntries(new FormData(e.currentTarget)));
    setErrors(errs);
    if (!valid) { setSubmitCount((n) => n + 1); return; }

    if (isEdit) {
      if (!dispatch({ type: 'task/update', id: task.id, data: value })) return;
      nav.task(task.id);
      toast('Task updated', { type: 'success' });
    } else {
      const id = createId();
      if (!dispatch({ type: 'task/add', id, data: value })) return;
      focusCardLater(id);
      nav.board();
      toast(`Created “${value.title}”`, { type: 'success' });
    }
  };

  // Clear a field's error as soon as the user edits it.
  const clearError = (name: FieldName) => errors[name] && setErrors(({ [name]: _, ...rest }) => rest);

  const field = (name: FieldName, label: ReactNode, control: (a11y: object) => ReactNode, hint = '') => (
    <div className={cx('form-field', errors[name] && 'has-error')} onInput={() => clearError(name)}>
      <label htmlFor={`f-${name}`}>{label}</label>
      {control({
        id: `f-${name}`,
        name,
        'aria-invalid': Boolean(errors[name]),
        'aria-describedby': cx(hint && `f-${name}-hint`, `f-${name}-error`),
      })}
      {hint && <p className="form-hint" id={`f-${name}-hint`}>{hint}</p>}
      <p className="form-error" id={`f-${name}-error`} role="alert" hidden={!errors[name]}>{errors[name]}</p>
    </div>
  );

  return (
    <Modal
      title={isEdit ? <>Edit task <span className="muted">#{task.seq}</span></> : 'New task'}
      returnFocusTaskId={task?.id}
    >
      <form ref={formRef} className="dialog__body form" noValidate onSubmit={onSubmit}>
        {field('title', <>Title <span className="req">*</span></>, (p) => (
          <input {...p} type="text" maxLength={LIMITS.titleMax + 20} defaultValue={t.title} placeholder="e.g. Review 10 papers on topic X" autoComplete="off" autoFocus />
        ))}
        {field('description', 'Description', (p) => (
          <textarea {...p} rows={5} defaultValue={t.description} placeholder="Notes, links, acceptance criteria…" />
        ), `Up to ${LIMITS.descriptionMax} characters.`)}
        <div className="form-row">
          {field('status', 'Column', (p) => (
            <select {...p} defaultValue={t.status}>
              {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          ))}
          {field('priority', 'Priority', (p) => (
            <select {...p} defaultValue={t.priority}>
              {PRIORITIES.map((pr) => <option key={pr} value={pr}>{pr[0].toUpperCase() + pr.slice(1)}</option>)}
            </select>
          ))}
          {field('dueDate', 'Due date', (p) => <input {...p} type="date" defaultValue={t.dueDate} />)}
        </div>
        {field('tags', 'Labels', (p) => (
          <input {...p} type="text" defaultValue={t.tags} placeholder="thesis, literature" />
        ), `Comma-separated, max ${LIMITS.tagsMax}.`)}
        <footer className="dialog__footer">
          <button type="button" className="btn" onClick={() => (isEdit ? nav.task(task.id) : nav.board())}>Cancel</button>
          <button type="submit" className="btn btn--primary">{isEdit ? 'Save changes' : 'Create task'}</button>
        </footer>
      </form>
    </Modal>
  );
}
