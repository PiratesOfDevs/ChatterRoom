import React, { useRef } from 'react';

// A sideways swipe at least this long (and mostly sideways) counts
const SWIPE_PX = 48;

/** Touch handlers that report clearly sideways swipes (+1 = towards the next page), leaving vertical scrolling to the browser. */
export const useSwipe = (onSwipe: (step: 1 | -1) => void) => {
  const touch = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (event: React.TouchEvent) => {
      const t = event.touches[0];
      touch.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (event: React.TouchEvent) => {
      const start = touch.current;
      touch.current = null;
      if (!start) return;
      const t = event.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1);
    },
  };
};
