/**
 * Focus-trap helpers for modal dialogues (#24).
 *
 * Pure index/keyboard logic, kept free of DOM types (beyond the element
 * shapes it is given) so the trap behaviour can be unit-tested with fakes
 * in a Node test environment — the same injectable-dependency style as
 * `chatViewport.ts`.
 */

/** Selector matching the elements Tab should cycle through inside a dialog. */
export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), '
  + 'select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Minimal element shape the trap needs: anything it can move focus to. */
export interface FocusableElement {
  focus(): void;
}

/** Minimal keyboard-event shape the trap needs. */
export interface TrapKeyEvent {
  key: string;
  shiftKey: boolean;
  preventDefault(): void;
}

/**
 * Work out which focusable element receives focus on Tab / Shift+Tab.
 *
 * Wraps around at both ends (that wrap is what makes it a trap), and treats
 * an unknown current position (`-1`, e.g. focus is on the dialog panel
 * itself) as "enter at the first element", or the last with Shift held.
 *
 * @returns The next index, or `-1` when there is nothing focusable.
 */
export const nextFocusableIndex = (currentIndex: number, count: number, shiftKey: boolean): number => {
  if (count <= 0) return -1;
  if (currentIndex < 0 || currentIndex >= count) {
    return shiftKey ? count - 1 : 0;
  }
  return (currentIndex + (shiftKey ? -1 : 1) + count) % count;
};

/**
 * Handle a Tab keydown inside a dialog: move focus to the next (or, with
 * Shift, previous) focusable element, wrapping around the ends.
 *
 * @returns `true` when the event was handled (Tab with at least one
 * focusable element), `false` when the caller should let it pass through.
 */
export const trapTabKey = (
  event: TrapKeyEvent,
  focusables: readonly FocusableElement[],
  activeIndex: number,
): boolean => {
  if (event.key !== 'Tab' || focusables.length === 0) return false;
  const next = nextFocusableIndex(activeIndex, focusables.length, event.shiftKey);
  event.preventDefault();
  focusables[next].focus();
  return true;
};

/** Whether a keydown key is the Escape key (also covers legacy `Esc`). */
export const isEscapeKey = (key: string): boolean => key === 'Escape' || key === 'Esc';
