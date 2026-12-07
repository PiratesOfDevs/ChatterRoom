import React, { useLayoutEffect, useRef, useState } from 'react';
import { WoodenButton } from './WoodenButton';
import { BrassControlButton } from './BrassControlButton';

const NAV_ITEMS = ['Home', 'About', 'Features', 'Tech stack', 'Crew'];

/** Map marker on the voyage route: a diamond that turns amber and twists on hover, or a compass rose for the active section. */
const VoyageMarker = React.forwardRef<SVGSVGElement, { active: boolean }>(({ active }, ref) => (
  <svg ref={ref} viewBox="0 0 18 18" className="relative h-[18px] w-[18px] shrink-0" aria-hidden="true">
    {active ? (
      <>
        <circle cx="9" cy="9" r="7.6" fill="#0f1724" stroke="#fbbf24" strokeWidth="1.2" />
        <path d="M9 0.8 L10.7 7.3 L17.2 9 L10.7 10.7 L9 17.2 L7.3 10.7 L0.8 9 L7.3 7.3 Z" fill="#fbbf24" stroke="#080d30" strokeWidth="0.8" strokeLinejoin="round" />
        <circle cx="9" cy="9" r="1.4" fill="#0f1724" />
      </>
    ) : (
      <g className="origin-center transition-transform duration-200 group-hover/nav:rotate-[22deg] group-hover/nav:scale-110">
        <path d="M9 2.5 L15.5 9 L9 15.5 L2.5 9 Z" fill="#0f1724" strokeWidth="1.5" className="stroke-slate-500 transition-colors group-hover/nav:stroke-amber-400" />
        <circle cx="9" cy="9" r="1.5" className="fill-slate-500 transition-colors group-hover/nav:fill-amber-400" />
      </g>
    )}
  </svg>
));
VoyageMarker.displayName = 'VoyageMarker';

// Sideways sway of each leg of the route between two markers (px), uneven so it reads like a hand-drawn map trail
const ROUTE_SWAY = [9, -7, 11, -8, 6];
const DASH = 6;
const GAP = 5;

interface RouteLeg {
  d: string;
  periods: number; // whole dash-and-gap repeats along the leg, so each leg starts and ends on a whole dash
}

/**
 * Builds the route as one leg per pair of neighbouring marker centres. Each leg leaves and enters its markers
 * travelling straight up the rail (so it meets the diamond tips), and sways sideways through its midpoint.
 */
const routeLegs = (points: [number, number][]): RouteLeg[] =>
  points.slice(1).map(([x, y], i) => {
    const [px, py] = points[i];
    const k = (y - py) / 4;
    const mx = (px + x) / 2 + ROUTE_SWAY[i % ROUTE_SWAY.length];
    const my = (py + y) / 2;
    const d = `M${px} ${py} C${px} ${py + k} ${mx} ${my - k} ${mx} ${my} C${mx} ${my + k} ${x} ${y - k} ${x} ${y}`;
    // Rough length is enough to pick the count; pathLength then fits the dashes to the exact curve
    const length = Math.hypot(mx - px, my - py) + Math.hypot(x - mx, y - my);
    return { d, periods: Math.max(1, Math.round(length / (DASH + GAP))) };
  });

/** GitHub mark (Octicons) */
const GitHubMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
  </svg>
);

/** Small upright plank behind the active nav label, drawn like the wooden buttons (grain, worn edge, nails). */
const NavPlankBacking: React.FC = () => (
  <svg viewBox="0 0 30 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
    <path d="M7 5 L16 7 L27 4 L29 22 L27 60 L30 100 L26 118 L15 116 L5 119 L3 92 L5 52 L2 16 Z" fill="#06080d" transform="translate(1.5 2)" />
    <path d="M5 3 L16 5 L26 2 L28 20 L26 60 L29 100 L25 118 L14 116 L4 119 L2 90 L4 50 L1 14 Z" fill="#3a2431" stroke="#1a0f14" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    <path d="M10 16 C8 44 12 78 9 104 M20 14 C22 50 18 80 21 106" fill="none" stroke="#25151f" strokeWidth="1.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    <path d="M4 10 L3 44 M27 70 L28 96" fill="none" stroke="#5a3a48" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    <path d="M17 58 L13 66" fill="none" stroke="#1a0f14" strokeWidth="1" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    <circle cx="15" cy="9" r="2.2" fill="#fbbf24" />
    <circle cx="15" cy="111" r="2.2" fill="#fbbf24" />
  </svg>
);

interface SideRailNavProps {
  shown: boolean; // rails slide in from their edges when false turns true, and back out when it turns false
  section: number;
  onNavigate: (section: number) => void;
  onTryIt: () => void;
}

/** Side rails shown after the hero: section links on the left; Try it, previous/next and GitHub on the right. */
export const SideRailNav: React.FC<SideRailNavProps> = ({ shown, section, onNavigate, onTryIt }) => {
  const navRef = useRef<HTMLElement>(null);
  const leftRef = useRef<HTMLElement>(null);
  const rightRef = useRef<HTMLElement>(null);

  // Rails that have slid away can't be tabbed to or clicked
  useLayoutEffect(() => {
    leftRef.current?.toggleAttribute('inert', !shown);
    rightRef.current?.toggleAttribute('inert', !shown);
  }, [shown]);
  const markerRefs = useRef<(SVGSVGElement | null)[]>([]);
  const [route, setRoute] = useState<RouteLeg[]>([]);

  // Measure the marker centres and re-measure whenever the nav, a marker or a label changes size (or fonts load), so the route always runs through them
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const box = nav.getBoundingClientRect();
      const points = markerRefs.current
        .filter((m): m is SVGSVGElement => m !== null)
        .map((m) => {
          const r = m.getBoundingClientRect();
          return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top] as [number, number];
        })
        .sort((p, q) => p[1] - q[1]);
      setRoute(routeLegs(points));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    nav.querySelectorAll('button').forEach((button) => observer.observe(button));
    markerRefs.current.forEach((marker) => marker && observer.observe(marker));
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [section]);

  return (
    <>
      <aside
        ref={leftRef}
        className={`absolute inset-y-0 left-0 z-20 flex w-12 flex-col items-center justify-between bg-[#0f1724] py-6 transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none md:w-20 md:py-8 ${shown ? '' : '-translate-x-full'}`}
      >
        {/* Brand: the homepage's flag mark upright, with the wordmark running up the rail (wordmark hidden on short screens so the nav fits) */}
        <button
          type="button"
          onClick={() => onNavigate(0)}
          aria-label="ChatterRoom, back to the start"
          className="flex flex-col items-center gap-2 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <span className="text-2xl leading-none md:text-3xl" aria-hidden="true">
            🏴‍☠️
          </span>
          <span className="rotate-180 text-xl font-extrabold tracking-tight text-slate-50 [writing-mode:vertical-rl] md:text-2xl [@media(max-height:760px)]:hidden">
            Chatter<span className="text-amber-400">Room</span>
          </span>
        </button>
        <nav ref={navRef} aria-label="Sections" className="relative flex flex-col-reverse gap-3 md:gap-4">
          {/* Winding dashed route through the voyage markers */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            {route.map((leg) => (
              <path
                key={leg.d}
                d={leg.d}
                pathLength={leg.periods * (DASH + GAP)}
                fill="none"
                strokeWidth="2"
                strokeDasharray={`${DASH} ${GAP}`}
                className="stroke-slate-600"
              />
            ))}
          </svg>
          {NAV_ITEMS.map((label, i) => {
            const active = section === i;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(i)}
                aria-current={active ? 'true' : undefined}
                className="group/nav relative flex items-center gap-1 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 md:gap-2"
              >
                <VoyageMarker
                  active={active}
                  ref={(el) => {
                    markerRefs.current[i] = el;
                  }}
                />
                <span
                  className={`relative rotate-180 px-1.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors [writing-mode:vertical-rl] md:text-xs ${
                    active ? 'text-amber-400' : 'text-slate-400 group-hover/nav:text-amber-400'
                  }`}
                >
                  {active && <NavPlankBacking />}
                  <span className="relative [text-shadow:0_1px_0_#1a0f14]">{label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      <aside
        ref={rightRef}
        className={`absolute inset-y-0 right-0 z-20 flex w-12 flex-col items-center justify-between bg-[#0f1724] py-6 transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none md:w-20 md:py-8 ${shown ? '' : 'translate-x-full'}`}
      >
        {/* Try it plaque, turned to run up the rail */}
        <div className="relative h-24 w-9">
          <WoodenButton variant="plaque" onClick={onTryIt} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap">
            Try it
          </WoodenButton>
        </div>
        <div className="flex flex-col items-center gap-3">
          <BrassControlButton direction="up" onClick={() => onNavigate(section - 1)} aria-label="Previous section" />
          <span className="font-mono text-[10px] text-slate-500 md:text-xs">
            <b className="text-amber-400">0{section + 1}</b> / 0{NAV_ITEMS.length}
          </span>
          <BrassControlButton
            direction="down"
            onClick={() => onNavigate(section + 1)}
            disabled={section === NAV_ITEMS.length - 1}
            aria-label="Next section"
          />
        </div>
        {/* GitHub plaque, turned to run up the rail like Try it */}
        <div className="relative h-28 w-9">
          <WoodenButton
            variant="plaque"
            href="https://github.com/PiratesOfDevs/ChatterRoom"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap"
          >
            <GitHubMark className="h-4 w-4 rotate-90" />
            GitHub
          </WoodenButton>
        </div>
      </aside>
    </>
  );
};
