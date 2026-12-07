import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { BACKDROP_MS, BackdropHandle, EASE, prefersReducedMotion, settled } from './landingMotion';

const CELL = 120; // one major square of the drafting grid
const CELL_TIME = 320; // each square takes this long to be plotted; the rest of the time is the cascade

/**
 * Tech stack background: the navy drafting sheet with its technical grid.
 * It is plotted square by square in a diagonal cascade across the grid, and un-plotted in reverse.
 */
export const BlueprintBackdrop = forwardRef<BackdropHandle>((_, ref) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const fullRef = useRef<SVGRectElement>(null);
  const cellsRef = useRef<SVGGElement>(null);
  const [grid, setGrid] = useState({ cols: 0, rows: 0 });

  // Enough grid squares to cover the section at its current size
  useLayoutEffect(() => {
    const root = rootRef.current!;
    const measure = () => {
      const { width, height } = root.getBoundingClientRect();
      setGrid({ cols: Math.ceil(width / CELL), rows: Math.ceil(height / CELL) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useImperativeHandle(ref, () => {
    const cells = () => Array.from(cellsRef.current!.children) as SVGRectElement[];
    const stop = () => cells().forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
    const show = (shown: boolean) => {
      rootRef.current!.style.visibility = shown ? 'visible' : 'hidden';
      fullRef.current!.style.opacity = shown ? '1' : '0';
    };
    const plot = (drawing: boolean) => {
      stop();
      rootRef.current!.style.visibility = 'visible';
      fullRef.current!.style.opacity = '0';
      if (prefersReducedMotion()) {
        show(drawing);
        return Promise.resolve();
      }
      const list = cells();
      const reach = Math.max(1, ...list.map((c) => Number(c.dataset.order)));
      const cascade = BACKDROP_MS - CELL_TIME;
      const animations = list.map((c) => {
        const order = Number(c.dataset.order) / reach;
        // Drawn from the top-left corner outwards; erased from the far corner back
        const delay = (drawing ? order : 1 - order) * cascade;
        return c.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], {
          duration: CELL_TIME,
          delay,
          easing: EASE,
          fill: 'both',
          direction: drawing ? 'normal' : 'reverse',
        });
      });
      return settled(animations).then(() => {
        show(drawing);
        stop();
      });
    };
    return { reveal: () => plot(true), conceal: () => plot(false), set: (shown) => (stop(), show(shown)) };
  }, []);

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0" style={{ visibility: 'hidden' }} aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full">
        <defs>
          <pattern id="blueprint-grid-fine" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0 H0 V24" fill="none" stroke="#132544" strokeWidth="1" />
          </pattern>
          <pattern id="blueprint-grid" width="120" height="120" patternUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="url(#blueprint-grid-fine)" />
            <path d="M120 0 H0 V120" fill="none" stroke="#1a3056" strokeWidth="1" />
          </pattern>
          <mask id="blueprint-plotted" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <rect ref={fullRef} width="100%" height="100%" fill="#fff" style={{ opacity: 0 }} />
            <g ref={cellsRef}>
              {Array.from({ length: grid.cols * grid.rows }, (_, i) => {
                const col = i % grid.cols;
                const row = Math.floor(i / grid.cols);
                return (
                  <rect
                    key={`${col}-${row}`}
                    data-order={col + row}
                    x={col * CELL - 0.5}
                    y={row * CELL - 0.5}
                    width={CELL + 1}
                    height={CELL + 1}
                    fill="#fff"
                    style={{ transformBox: 'fill-box', transformOrigin: 'center', transform: 'scale(0)' }}
                  />
                );
              })}
            </g>
          </mask>
        </defs>
        <g mask="url(#blueprint-plotted)">
          <rect width="100%" height="100%" fill="#0d1a30" />
          <rect width="100%" height="100%" fill="url(#blueprint-grid)" />
        </g>
      </svg>
    </div>
  );
});
BlueprintBackdrop.displayName = 'BlueprintBackdrop';
