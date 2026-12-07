import { useEffect, useRef, useState } from 'react';

// Marks the phone layout's sticky navbar, so reveals only count what is visible below it
export const NAVBAR_ATTR = 'data-mobile-navbar';

/** Where the sticky navbar ends on screen (0 if there is none). */
export const navbarBottom = () => document.querySelector(`[${NAVBAR_ATTR}]`)?.getBoundingClientRect().bottom ?? 0;

// How long the anchor must stay in view before it reveals, so scrolling quickly past doesn't play the entrance off screen
const SETTLE_MS = 150;
// If the reader stops with part of the anchor showing (at least this share of what's needed), reveal after this long so nothing stays hidden
const DWELL_MS = 700;
const PARTLY = 0.4;
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

interface RevealOptions {
  view?: number; // share of the screen below the navbar the anchor must fill
  self?: number; // or this share of the anchor itself, whichever is less
}

/**
 * Reports when an element (a section's artwork or another reveal anchor) is in view below the sticky navbar,
 * and calls `onReveal` once, so an entrance waits for the reader instead of playing off screen.
 */
export const useRevealOnView = <T extends Element>(onReveal?: () => void, { view = 0.35, self = 0.6 }: RevealOptions = {}) => {
  const ref = useRef<T>(null);
  const [revealed, setRevealed] = useState(false);
  const callback = useRef(onReveal);
  callback.current = onReveal;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let done = false;
    let settle = 0;
    let dwell = 0;
    const reveal = () => {
      if (done) return;
      done = true;
      window.clearTimeout(settle);
      window.clearTimeout(dwell);
      observer.disconnect();
      setRevealed(true);
      callback.current?.();
    };
    const navbar = document.querySelector(`[${NAVBAR_ATTR}]`)?.getBoundingClientRect().height ?? 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const space = entry.rootBounds?.height ?? window.innerHeight;
        const seen = entry.intersectionRect.height;
        const need = Math.min(view * space, self * entry.boundingClientRect.height) - 1;
        window.clearTimeout(settle);
        if (entry.isIntersecting && seen >= need) settle = window.setTimeout(reveal, SETTLE_MS);
        if (!entry.isIntersecting || seen < need * PARTLY) {
          window.clearTimeout(dwell);
          dwell = 0;
        } else if (!dwell) dwell = window.setTimeout(reveal, DWELL_MS);
      },
      { rootMargin: `-${Math.round(navbar)}px 0px 0px 0px`, threshold: THRESHOLDS },
    );
    observer.observe(element);
    return () => {
      window.clearTimeout(settle);
      window.clearTimeout(dwell);
      observer.disconnect();
    };
  }, [view, self]);

  return [ref, revealed] as const;
};
