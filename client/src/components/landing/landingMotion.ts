// Shared timing for every landing page transition, so all chapters move with the same rhythm
export const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
export const CONTENT_EXIT_MS = 420; // outgoing heading, text and props leave
export const BACKDROP_MS = 760; // one background turns into the next
export const RAIL_SLIDE_MS = 700; // side rails slide in or out (kept in step with the CSS in SideRailNav)

/** Controls for a section background that covers the sea: its signature reveal, the same motion reversed, and an instant switch. */
export interface BackdropHandle {
  reveal: () => Promise<void>;
  conceal: () => Promise<void>;
  set: (shown: boolean) => void;
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Resolves when every animation has finished (or was cancelled by a newer one). */
export const settled = (animations: Animation[]) => Promise.all(animations.map((a) => a.finished.catch(() => undefined))).then(() => undefined);

/**
 * Plays a section's own entrance backwards, quickly enough to finish in `ms`:
 * whatever arrived last leaves first, so leaving a section mirrors arriving at it.
 */
export const reverseEntrance = async (root: HTMLElement, ms: number) => {
  root.style.pointerEvents = 'none';
  const entrance = root
    .getAnimations({ subtree: true })
    .filter((a): a is CSSAnimation => a instanceof CSSAnimation && Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity));
  // How far the entrance has got: every part started together, so the furthest-along clock is the section's own
  const elapsed = Math.max(1, ...entrance.map((a) => Number(a.currentTime ?? 0)));
  if (ms <= 0) return;
  const rate = Math.max(1, elapsed / ms);
  entrance.forEach((a) => {
    a.playbackRate = -rate;
    a.play();
    // Rewind every part from the same moment, so parts that finished early wait their turn instead of leaving at once
    a.currentTime = elapsed;
  });
  await wait(ms);
};
