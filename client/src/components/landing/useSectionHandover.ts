import { RefObject, useLayoutEffect } from 'react';

// One timeline for a hand-over between two landing sections (ms from the navigation click)
const EXIT_TIME = 420; // outgoing heading and content leave
const EXIT_STAGGER = 70; // gap between each outgoing piece
export const ENTER_AT = 380; // incoming section starts its own entrance
const BACKDROP_CLEAR_AT = 650; // outgoing background is wiped away under the incoming one
const BACKDROP_CLEAR_TIME = 900;
const EASE = 'cubic-bezier(0.45, 0, 0.25, 1)';

// The section that unmounted most recently, so the next one can wait for its exit
let leaving: { node: HTMLElement; at: number } | null = null;
let ghostCount = 0;
// Backgrounds of outgoing copies still on screen, cleared together so quick navigation never shows a gap
const backdrops = new Set<HTMLElement>();

/** Wipes every outgoing background away together on the newest timeline, then removes its copy. */
const clearBackdrops = () => {
  backdrops.forEach((backdrop) => {
    // Carry on from however much of it is already wiped
    const wiped = parseFloat(getComputedStyle(backdrop).clipPath.match(/([\d.]+)%\)$/)?.[1] ?? '0');
    backdrop.getAnimations().forEach((a) => a.id === 'handover-clear' && a.cancel());
    const clear = backdrop.animate([{ clipPath: `inset(0 0 0 ${wiped}%)` }, { clipPath: 'inset(0 0 0 100%)' }], {
      id: 'handover-clear',
      duration: BACKDROP_CLEAR_TIME,
      delay: BACKDROP_CLEAR_AT,
      easing: EASE,
      fill: 'forwards',
    });
    clear.onfinish = () => {
      backdrops.delete(backdrop);
      backdrop.parentElement?.remove();
    };
  });
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Gives copied SVG ids a new suffix so the copy never steals the live section's masks and filters. */
const renameIds = (root: Element, suffix: string) => {
  const ids = new Map<string, string>();
  root.querySelectorAll('[id]').forEach((el) => {
    ids.set(el.id, `${el.id}${suffix}`);
    el.id = `${el.id}${suffix}`;
  });
  if (!ids.size) return;
  root.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      if (!attr.value.includes('#')) continue;
      const next = attr.value.replace(/#([\w-]+)/g, (match, id: string) => (ids.has(id) ? `#${ids.get(id)}` : match));
      if (next !== attr.value) el.setAttribute(attr.name, next);
    }
  });
};

/**
 * Hands a landing section over to the next one on a single timeline.
 * When this section leaves, a frozen copy of it stays behind: its content slides out to the left,
 * then its background is wiped away beneath the next section. When this section arrives straight
 * after another one left, its entrance waits until that content has cleared.
 * The section's background must be its first child element.
 */
export const useSectionHandover = (ref: RefObject<HTMLElement>) => {
  useLayoutEffect(() => {
    const node = ref.current;
    const parent = node?.parentElement;
    if (!node || !parent || reducedMotion()) return;

    // Hold this entrance while the outgoing section's content clears
    if (leaving && !leaving.node.isConnected && performance.now() - leaving.at < 200) {
      node.classList.add('landing-hold');
      window.setTimeout(() => node.classList.remove('landing-hold'), ENTER_AT);
    }
    leaving = null;

    return () => {
      leaving = { node, at: performance.now() };
      // Where every running animation in this section is right now, element by element
      const elements = [node, ...Array.from(node.querySelectorAll('*'))];
      const times = elements.map((el) => el.getAnimations().map((a) => a.currentTime));

      // React has removed the section by the time this runs; if it hasn't, this was not a real exit
      queueMicrotask(() => {
        if (node.isConnected) return;
        const ghost = node.cloneNode(true) as HTMLElement;
        ghost.classList.remove('landing-hold');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.setAttribute('inert', '');
        ghost.style.pointerEvents = 'none';
        ghost.dataset.handoverCopy = '';
        renameIds(ghost, `-leaving-${++ghostCount}`);
        // Above earlier copies, below the live sections
        const firstLive = Array.from(parent.children).find((el) => !el.hasAttribute('data-handover-copy'));
        parent.insertBefore(ghost, firstLive ?? null);

        // Freeze the copy exactly where the section was, so nothing restarts
        const copies = [ghost, ...Array.from(ghost.querySelectorAll('*'))];
        copies.forEach((el, i) =>
          el.getAnimations().forEach((a, k) => {
            a.currentTime = times[i]?.[k] ?? a.currentTime;
            a.pause();
          }),
        );

        // Content leaves to the left, one piece after another
        const [backdrop, ...content] = Array.from(ghost.children) as HTMLElement[];
        const pieces = content.flatMap((child) => (child.children.length ? (Array.from(child.children) as HTMLElement[]) : [child]));
        pieces.forEach((piece, i) =>
          piece.animate({ opacity: 0, transform: 'translateX(-56px)' }, { duration: EXIT_TIME - i * 20, delay: i * EXIT_STAGGER, easing: 'ease-in', fill: 'forwards' }),
        );

        // Background is wiped away left to right, trailing behind the incoming background
        if (backdrop) backdrops.add(backdrop);
        else window.setTimeout(() => ghost.remove(), EXIT_TIME + EXIT_STAGGER * pieces.length);
        clearBackdrops();
      });
    };
  }, [ref]);
};
