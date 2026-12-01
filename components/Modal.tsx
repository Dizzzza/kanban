'use client';
// Accessible dialog: focus on open, focus trap, backdrop close, focus restore on close.
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/lib/utils';
import { cardFocusSelector } from './Board';
import { useNav } from './useNav';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Card to focus when the dialog closes and the previously focused element is gone. */
  returnFocusTaskId?: string;
}

export function Modal({ title, children, wide = false, returnFocusTaskId }: ModalProps) {
  const nav = useNav();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    document.body.classList.add('has-modal');
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      (dialog.querySelector<HTMLElement>('[autofocus]') ?? dialog).focus();
    }
    return () => {
      document.body.classList.remove('has-modal');
      // Defer: the next dialog (e.g. details → edit) may already be mounting.
      requestAnimationFrame(() => {
        if (document.querySelector('.dialog')) return;
        if (before?.isConnected && before !== document.body) { before.focus(); return; }
        if (returnFocusTaskId) document.querySelector<HTMLElement>(cardFocusSelector(returnFocusTaskId))?.focus();
      });
    };
  }, [returnFocusTaskId]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) nav.board(); }} onKeyDown={onKeyDown}>
      <div ref={dialogRef} className={cx('dialog', wide && 'dialog--wide')} role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1}>
        <header className="dialog__header">
          <h2 id="dialog-title">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => nav.board()}>✕</button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function NotFoundDialog({ message = 'This task does not exist or has been deleted.' }: { message?: string }) {
  const nav = useNav();
  return (
    <Modal title="Not found">
      <div className="dialog__body"><p>{message}</p></div>
      <footer className="dialog__footer">
        <button type="button" className="btn btn--primary" autoFocus onClick={() => nav.board()}>Back to board</button>
      </footer>
    </Modal>
  );
}
