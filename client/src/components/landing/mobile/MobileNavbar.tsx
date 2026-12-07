import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WoodenButton } from '../WoodenButton';
import { BrassControlButton } from '../BrassControlButton';
import { GitHubMark, NAV_ITEMS, RouteLeg, VoyageMarker, routeLegs, DASH, GAP } from '../SideRailNav';
import { EASE } from '../landingMotion';
import { BrandFlag, BrandWordmark } from '../BrandMark';

const REPO_URL = 'https://github.com/PiratesOfDevs/ChatterRoom';

/** Small nailed plank behind the active menu label: the side rail's plank, laid on its side for horizontal text. */
const MenuPlankBacking: React.FC = () => (
  <svg viewBox="0 0 120 30" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
    <path d="M5 7 L60 5 L117 7 L119 16 L117 28 L60 27 L4 29 L2 18 Z" fill="#06080d" transform="translate(1.5 1.5)" />
    <path d="M4 5 L40 3 L80 5 L116 3 L118 14 L116 27 L70 25 L30 27 L3 26 L1 15 Z" fill="#3a2431" stroke="#1a0f14" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    <path d="M12 10 C40 8 80 12 108 9 M10 20 C44 22 80 18 110 21" fill="none" stroke="#25151f" strokeWidth="1.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    <path d="M8 4 L44 3 M74 4 L110 3" fill="none" stroke="#5a3a48" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    <circle cx="8" cy="15" r="2" fill="#fbbf24" />
    <circle cx="112" cy="15" r="2" fill="#fbbf24" />
  </svg>
);

interface MobileNavbarProps {
  active: number; // section currently on screen
  onNavigate: (section: number) => void;
  onTryIt: () => void;
}

/**
 * Phone layout navigation: a sticky bar with the logo, Try it and a brass menu button. The menu slides down
 * with the sections along the winding voyage route (markers, compass rose and nailed plank for the current one) and GitHub.
 */
export const MobileNavbar: React.FC<MobileNavbarProps> = ({ active, onNavigate, onTryIt }) => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const markerRefs = useRef<(SVGSVGElement | null)[]>([]);
  const [route, setRoute] = useState<RouteLeg[]>([]);

  // A closed menu can't be tabbed into
  useLayoutEffect(() => {
    panelRef.current?.toggleAttribute('inert', !open);
  }, [open]);

  // Escape closes the menu
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Route through the measured marker centres, re-measured when the list changes size
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const box = list.getBoundingClientRect();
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
    observer.observe(list);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [active]);

  const go = (section: number) => {
    setOpen(false);
    onNavigate(section);
  };

  return (
    <header data-mobile-navbar className="sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
      <div className="relative z-10 flex h-16 items-center justify-between gap-3 border-b border-slate-800 bg-[#0f1724] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
        <button
          type="button"
          onClick={() => go(0)}
          aria-label="ChatterRoom, back to the top"
          className="flex min-h-11 shrink-0 items-center gap-2 text-lg font-extrabold min-[360px]:text-xl tracking-tight text-slate-50 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <BrandFlag />
          <span>
            <BrandWordmark />
          </span>
        </button>
        <div className="flex items-center gap-2 min-[360px]:gap-3">
          <WoodenButton variant="plaque" onClick={onTryIt} className="whitespace-nowrap before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']">
            Try it
          </WoodenButton>
          <BrassControlButton
            direction={open ? 'close' : 'menu'}
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="landing-mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="h-11 w-11"
          />
        </div>
      </div>

      {/* Tapping the page behind the open menu closes it */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 -z-10 bg-[#0B111A]/60 transition-opacity duration-300 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />

      {/* The menu slides down from under the bar, and back up when closed */}
      <div className="pointer-events-none absolute inset-x-0 top-full overflow-hidden">
        <div
          ref={panelRef}
          id="landing-mobile-menu"
          className={`pointer-events-auto border-b border-slate-800 bg-[#0f1724] px-[max(1.5rem,env(safe-area-inset-left))] pb-6 pt-4 transition-transform duration-[450ms] motion-reduce:transition-none ${open ? 'translate-y-0' : '-translate-y-full'}`}
          style={{ transitionTimingFunction: EASE }}
        >
          <nav aria-label="Sections">
            <ul ref={listRef} className="relative">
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
                const current = active === i;
                return (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={current ? 'true' : undefined}
                      className="group/nav relative flex min-h-12 w-full items-center gap-4 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                    >
                      <VoyageMarker
                        active={current}
                        ref={(el) => {
                          markerRefs.current[i] = el;
                        }}
                      />
                      <span
                        className={`relative px-3 py-1.5 text-sm font-semibold uppercase tracking-[0.18em] transition-colors ${
                          current ? 'text-amber-400' : 'text-slate-300 [@media(hover:hover)]:group-hover/nav:text-amber-400 [@media(hover:none)]:group-active/nav:text-amber-400'
                        }`}
                      >
                        {current && <MenuPlankBacking />}
                        <span className="relative [text-shadow:0_1px_0_#1a0f14]">{label}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-5 border-t border-slate-800 pt-5">
            <WoodenButton variant="signboard" href={REPO_URL} aria-label="ChatterRoom on GitHub">
              <GitHubMark className="h-5 w-5" />
              View on GitHub
            </WoodenButton>
          </div>
        </div>
      </div>
    </header>
  );
};
