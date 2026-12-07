import React, { useRef, useState } from 'react';
import { WantedPoster } from '../WantedPoster';
import { NoticeBoardWall } from '../NoticeBoardWall';
import { POSTERS, usePostersPerPage } from '../CrewSection';
import { BACKDROP_MS, BackdropHandle } from '../landingMotion';
import { useRevealOnView } from './useRevealOnView';
import { MobilePager } from './MobilePager';
import { useSwipe } from './useSwipe';

/**
 * Phone layout Crew: the midnight timber wall is painted in once the posters' spot comes into view, then the wanted posters
 * are pinned to it, a page at a time (one on phones, two on wider screens). The brass arrows or a sideways swipe turn the page.
 */
export const MobileCrewSection: React.FC = () => {
  const wall = useRef<BackdropHandle>(null);
  const [headingRef, headingShown] = useRevealOnView<HTMLDivElement>(undefined, { view: 0.12, self: 1 });
  const [postersRef, postersShown] = useRevealOnView<HTMLDivElement>(() => wall.current?.reveal());
  const perPage = Math.min(usePostersPerPage(), 2);
  const pages = Math.ceil(POSTERS.length / perPage);
  const [page, setPage] = useState(0);
  const [turned, setTurned] = useState(false);
  const current = Math.min(page, pages - 1);
  const shown = POSTERS.slice(current * perPage, current * perPage + perPage);

  const turnTo = (next: number) => {
    if (next < 0 || next >= pages) return;
    setTurned(true);
    setPage(next);
  };
  const swipe = useSwipe((step) => turnTo(current + step));

  return (
    <section id="crew" className="relative scroll-mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden">
      <NoticeBoardWall ref={wall} />
      <div className="relative mx-auto max-w-2xl px-[max(1.25rem,env(safe-area-inset-left))] py-16">
        <div ref={headingRef} data-reveal={headingShown ? 'shown' : 'waiting'}>
          <div className="landing-fade-in" style={{ animationDelay: '0ms' }}>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Crew</p>
            <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight [text-wrap:balance]">The crew who built it.</h2>
          </div>
        </div>

        <div ref={postersRef} data-reveal={postersShown ? 'shown' : 'waiting'}>
          <ul
            key={`${perPage}-${current}`}
            {...swipe}
            className="mx-auto mt-9 flex max-w-xl touch-pan-y items-start justify-center gap-6"
          >
            {shown.map((poster, i) => (
              <li
                key={poster.key}
                className={turned ? 'landing-fade-in' : 'crew-poster-settle'}
                style={{ flex: `0 0 calc((100% - ${(perPage - 1) * 1.5}rem) / ${perPage})`, animationDelay: `${turned ? i * 80 : BACKDROP_MS + i * 120}ms` }}
              >
                <div className={`mx-auto pt-2 ${perPage === 1 ? 'w-[min(76vw,19rem)]' : 'w-full'}`}>
                  <WantedPoster name={poster.name} login={poster.login} href={poster.href} portrait={poster.portrait} tilt={poster.tilt} />
                </div>
              </li>
            ))}
          </ul>

          {pages > 1 && <MobilePager page={current} pages={pages} onTurn={turnTo} label="crew page" className="mt-8" />}
        </div>
      </div>
    </section>
  );
};
