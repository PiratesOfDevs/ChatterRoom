import React, { useEffect, useId, useRef } from 'react';
import { FOCUSABLE_SELECTOR, isEscapeKey, trapTabKey } from '../lib/focusTrap';

export interface ModalProps {
  /** Whether the dialog is shown. */
  open: boolean;
  /** Called when the dialog requests dismissal (Escape, backdrop click, or a child button). */
  onClose: () => void;
  /** Dialog heading, rendered as the accessible name via `aria-labelledby`. */
  title: string;
  children: React.ReactNode;
}

/**
 * Minimal accessible modal dialogue (#24): traps Tab focus inside the
 * panel, closes on Escape or backdrop click, focuses the
 * `[data-autofocus]` element (or the first focusable) on open, and returns
 * focus to whatever was focused before it opened when it closes.
 */
export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children }) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusables = (): HTMLElement[] =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

    // Initial focus: explicit [data-autofocus] (e.g. the safe action), else
    // the first focusable, else the panel itself.
    const initial = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? panel;
    initial?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEscapeKey(event.key)) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key === 'Tab') {
        const elements = focusables();
        trapTabKey(event, elements, elements.indexOf(document.activeElement as HTMLElement));
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onClick={() => onCloseRef.current()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-sm rounded-2xl border border-slate-300 bg-white p-6 text-slate-900 shadow-xl outline-none dark:border-amber-500/20 dark:bg-[#131C2B] dark:text-slate-100"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="text-lg font-bold tracking-wide">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
};
