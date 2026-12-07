import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArtifactPlaque } from '../ArtifactPlaque';
import { FEATURES, TILTS } from '../FeaturesSection';
import { NauticalChartBackdrop } from '../NauticalChartBackdrop';
import { BackdropHandle, EASE, prefersReducedMotion } from '../landingMotion';
import { useRevealOnView } from './useRevealOnView';
import { MobilePager } from './MobilePager';
import { useSwipe } from './useSwipe';

const PER_PAGE = 3;
const PAGES = Math.ceil(FEATURES.length / PER_PAGE);
// Page turn: the old plaques slide out one way, then the new ones slide in from the other
const OUT_MS = 180;
const IN_MS = 300;
const IN_DELAY = 130;
const TURN_PX = 28;
// The first plaques are set down as the chart unrolls beneath them
const PLAQUE_DELAYS = [260, 400, 540];

/**
 * Phone layout Features: the sea chart unrolls once the plaques come into view below the navbar, and the six plaques
 * are shown three at a time, turned with the brass arrows or a sideways swipe.
 */
export const MobileFeaturesSection: React.FC = () => {
  const chart = useRef<BackdropHandle>(null);
  const [headingRef, headingShown] = useRevealOnView<HTMLDivElement>(undefined, { view: 0.12, self: 1 });
  const [plaquesRef, plaquesShown] = useRevealOnView<HTMLDivElement>(() => chart.current?.reveal());
  const [page, setPage] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const pageRefs = useRef<(HTMLUListElement | null)[]>([]);
  const turn = useRef<{ from: number; step: 1 | -1 } | null>(null);

  const turnTo = (next: number) => {
    if (next < 0 || next >= PAGES || next === page) return;
    turn.current = { from: page, step: next > page ? 1 : -1 };
    setLeaving(prefersReducedMotion() ? null : page);
    setPage(next);
  };
  const swipe = useSwipe((step) => turnTo(page + step));

  // Slide the pages once the new one is in place; a newer turn cancels the older slides
  useLayoutEffect(() => {
    const t = turn.current;
    if (!t) return;
    turn.current = null;
    const incoming = pageRefs.current[page];
    const outgoing = pageRefs.current[t.from];
    pageRefs.current.forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
    if (!incoming || !outgoing || prefersReducedMotion()) return;
    outgoing.animate({ opacity: [1, 0], transform: ['none', `translateX(${-t.step * TURN_PX}px)`] }, { duration: OUT_MS, easing: EASE, fill: 'forwards' }).finished.then(
      () => setLeaving((l) => (l === t.from ? null : l)),
      () => undefined,
    );
    incoming.animate({ opacity: [0, 1], transform: [`translateX(${t.step * TURN_PX}px)`, 'none'] }, { duration: IN_MS, delay: IN_DELAY, easing: EASE, fill: 'backwards' });
  }, [page]);

  return (
    <section id="features" className="relative scroll-mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden">
      <NauticalChartBackdrop ref={chart} />
      <div className="relative mx-auto max-w-2xl px-[max(1.25rem,env(safe-area-inset-left))] py-16">
        <div ref={headingRef} data-reveal={headingShown ? 'shown' : 'waiting'}>
          <div className="landing-fade-in" style={{ animationDelay: '0ms' }}>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Features</p>
            <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight [text-wrap:balance]">Private by design, not by promise.</h2>
          </div>
        </div>

        <div ref={plaquesRef} data-reveal={plaquesShown ? 'shown' : 'waiting'} className="mt-9">
          {/* Both pages share one spot and the same three row heights, so turning the page never moves the layout */}
          <div {...swipe} className="grid touch-pan-y grid-rows-3 gap-5">
            {Array.from({ length: PAGES }, (_, p) => {
              const shown = p === page || p === leaving;
              return (
                <ul
                  key={p}
                  ref={(el) => {
                    pageRefs.current[p] = el;
                    el?.toggleAttribute('inert', p !== page);
                  }}
                  aria-hidden={p !== page}
                  className={`row-span-3 row-start-1 col-start-1 grid grid-rows-[subgrid] gap-5 ${shown ? '' : 'invisible'}`}
                >
                  {FEATURES.slice(p * PER_PAGE, p * PER_PAGE + PER_PAGE).map((feature, j) => {
                    const i = p * PER_PAGE + j;
                    return (
                      <li key={feature.title} className={p === 0 ? 'landing-plaque-in' : undefined} style={p === 0 ? { animationDelay: `${PLAQUE_DELAYS[j]}ms` } : undefined}>
                        <div className="h-full [&>article>div>div]:h-full [&>article>div]:h-full [&>article]:h-full" style={{ transform: `rotate(${TILTS[i] * 0.6}deg)` }}>
                          <ArtifactPlaque artifact={feature.artifact} number={i + 1} title={feature.title} text={feature.text} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              );
            })}
          </div>
          <div className="landing-fade-in" style={{ animationDelay: '700ms' }}>
            <MobilePager page={page} pages={PAGES} onTurn={turnTo} label="feature page" className="mt-8" />
          </div>
        </div>
      </div>
    </section>
  );
};
