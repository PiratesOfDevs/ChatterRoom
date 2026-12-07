import { forwardRef, useImperativeHandle, useRef } from 'react';
import { BACKDROP_MS, BackdropHandle, EASE, prefersReducedMotion, settled } from './landingMotion';

// Broad brushstrokes swept across the wall (1600 x 1000) at different angles and widths, each laid in the opposite direction to the last
const STROKES = [
  { d: 'M-220 230 C 260 60, 900 10, 1820 -80', w: 380 },
  { d: 'M1820 140 C 1250 330, 620 400, -220 600', w: 340 },
  { d: 'M-220 820 C 380 600, 1000 470, 1820 330', w: 360 },
  { d: 'M1820 620 C 1300 760, 640 700, -220 1060', w: 330 },
  { d: 'M-120 1180 C 420 900, 1120 760, 1820 960', w: 340 },
  { d: 'M1820 1120 C 1500 820, 1000 1080, 260 1200', w: 300 },
];
const STROKE_STAGGER = 90; // each stroke starts before the last has finished, so they overlap like a painter working down the wall

/**
 * Crew section wall: the finished midnight ship timber, painted into view with broad overlapping
 * brushstrokes (rough, streaky edges), and un-painted stroke by stroke in reverse.
 */
export const NoticeBoardWall = forwardRef<BackdropHandle>((_, ref) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const fullRef = useRef<SVGRectElement>(null);
  const strokesRef = useRef<SVGGElement>(null);

  useImperativeHandle(ref, () => {
    const strokes = () => Array.from(strokesRef.current!.children) as SVGPathElement[];
    const stop = () => strokes().forEach((s) => s.getAnimations().forEach((a) => a.cancel()));
    const show = (shown: boolean) => {
      rootRef.current!.style.visibility = shown ? 'visible' : 'hidden';
      fullRef.current!.style.opacity = shown ? '1' : '0';
    };
    const paint = (painting: boolean) => {
      stop();
      rootRef.current!.style.visibility = 'visible';
      fullRef.current!.style.opacity = '0';
      if (prefersReducedMotion()) {
        show(painting);
        return Promise.resolve();
      }
      const list = strokes();
      const strokeTime = BACKDROP_MS - STROKE_STAGGER * (list.length - 1);
      const animations = list.map((s, i) =>
        s.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: strokeTime,
          // Painted top to bottom; un-painted from the last stroke back up
          delay: (painting ? i : list.length - 1 - i) * STROKE_STAGGER,
          easing: EASE,
          fill: 'both',
          direction: painting ? 'normal' : 'reverse',
        }),
      );
      return settled(animations).then(() => {
        show(painting);
        stop();
      });
    };
    return { reveal: () => paint(true), conceal: () => paint(false), set: (shown) => (stop(), show(shown)) };
  }, []);

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0" style={{ visibility: 'hidden' }} aria-hidden="true">
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          {/* Streaky bristle edges: the strokes are pushed about by stretched noise */}
          <filter id="crew-brush-edge" filterUnits="userSpaceOnUse" x="-300" y="-300" width="2200" height="1600">
            <feTurbulence type="fractalNoise" baseFrequency="0.005 0.03" numOctaves="3" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="120" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <mask id="crew-painted" maskUnits="userSpaceOnUse" x="-300" y="-300" width="2200" height="1600">
            <rect ref={fullRef} x="-300" y="-300" width="2200" height="1600" fill="#fff" style={{ opacity: 0 }} />
            <g ref={strokesRef} filter="url(#crew-brush-edge)" fill="none" stroke="#fff" strokeLinecap="round">
              {STROKES.map(({ d, w }) => (
                <path key={d} d={d} strokeWidth={w} pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: 1 }} />
              ))}
            </g>
          </mask>
        </defs>
        <image href="/landing/notice-board.svg" width="1600" height="1000" preserveAspectRatio="none" mask="url(#crew-painted)" />
      </svg>
    </div>
  );
});
NoticeBoardWall.displayName = 'NoticeBoardWall';
