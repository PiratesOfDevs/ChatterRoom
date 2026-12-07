import { forwardRef, useImperativeHandle, useRef } from 'react';
import { BACKDROP_MS, BackdropHandle, EASE, prefersReducedMotion, settled } from './landingMotion';

// Map open (no clip) and rolled up against the left edge
const OPEN = 'inset(0 0% 0 0)';
const ROLLED = 'inset(0 100% 0 0)';

/**
 * Features background: the captain's dark sea chart. It unrolls from the left like a physical chart,
 * with the rolled-up paper travelling along its opening edge, and rolls back up the same way.
 */
export const NauticalChartBackdrop = forwardRef<BackdropHandle>((_, ref) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const latest = useRef(0); // the newest roll or switch; an older roll that finishes late leaves things alone

  useImperativeHandle(ref, () => {
    const roll = (opening: boolean) => {
      const id = ++latest.current;
      const chart = chartRef.current!;
      const paper = rollRef.current!;
      chart.getAnimations().forEach((a) => a.cancel());
      paper.getAnimations().forEach((a) => a.cancel());
      chart.style.visibility = 'visible';
      if (prefersReducedMotion()) {
        chart.style.clipPath = opening ? OPEN : ROLLED;
        chart.style.visibility = opening ? 'visible' : 'hidden';
        return Promise.resolve();
      }
      // Rolling back up is the same motion played in reverse
      const timing = { duration: BACKDROP_MS, easing: EASE, fill: 'both' as const, direction: opening ? ('normal' as const) : ('reverse' as const) };
      // The roll gets thinner as the paper comes off it, and is gone once the chart lies flat
      const travel = [
        { left: '0%', transform: 'translateX(-50%) scaleX(1.2)', opacity: 1 },
        { left: '100%', transform: 'translateX(-50%) scaleX(0.75)', opacity: 1, offset: 0.94 },
        { left: '100%', transform: 'translateX(-50%) scaleX(0.75)', opacity: 0 },
      ];
      const animations = [chart.animate({ clipPath: [ROLLED, OPEN] }, timing), paper.animate(travel, timing)];
      return settled(animations).then(() => {
        if (id !== latest.current) return;
        chart.style.clipPath = opening ? OPEN : ROLLED;
        if (!opening) chart.style.visibility = 'hidden';
        // Drop the finished animations so their held end frames (the roll on the left edge after rolling up) don't linger
        animations.forEach((a) => a.cancel());
      });
    };
    return {
      reveal: () => roll(true),
      conceal: () => roll(false),
      set: (shown) => {
        latest.current++;
        const chart = chartRef.current!;
        chart.getAnimations().forEach((a) => a.cancel());
        rollRef.current!.getAnimations().forEach((a) => a.cancel());
        chart.style.clipPath = shown ? OPEN : ROLLED;
        chart.style.visibility = shown ? 'visible' : 'hidden';
      },
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div ref={chartRef} className="absolute inset-0" style={{ clipPath: ROLLED, visibility: 'hidden' }}>
        <img src="/landing/sea-chart.svg" alt="" className="absolute inset-0 h-full w-full object-cover object-left-bottom" />
        {/* Chart border: double rule with alternating scale marks */}
        <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
          <rect x="1.2" y="1.8" width="97.6" height="96.4" fill="none" stroke="#2b3d5c" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <rect x="2.2" y="3.2" width="95.6" height="93.6" fill="none" stroke="#2b3d5c" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <rect x="1.7" y="2.5" width="96.6" height="95" fill="none" stroke="#2b3d5c" strokeWidth="7" strokeDasharray="36 36" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      {/* Rolled-up part of the chart riding its opening edge: a paper cylinder in the chart's own colours, casting a flat shadow on the opened map */}
      <div ref={rollRef} className="absolute inset-y-0 w-7 opacity-0" style={{ left: '0%' }}>
        <div className="absolute inset-y-0 -left-2 w-2 bg-black/35" />
        <svg viewBox="0 0 28 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <rect x="0" y="0" width="28" height="100" fill="#16243b" />
          <rect x="5" y="0" width="5" height="100" fill="#2b3d5c" />
          <rect x="11" y="0" width="1.5" height="100" fill="#3a5078" />
          <rect x="21" y="0" width="7" height="100" fill="#0a1220" />
          <rect x="0.5" y="0" width="27" height="100" fill="none" stroke="#2b3d5c" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  );
});
NauticalChartBackdrop.displayName = 'NauticalChartBackdrop';
