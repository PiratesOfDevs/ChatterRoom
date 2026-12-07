import React, { useEffect, useRef, useState } from 'react';
import { BrassControlButton } from './BrassControlButton';
import { NoticeBoardWall } from './NoticeBoardWall';
import { WantedPoster } from './WantedPoster';
import { useSectionHandover } from './useSectionHandover';

interface CrewMember {
  login?: string; // GitHub username, when the commits are linked to an account
  name?: string; // full name, when known
}

// Contributors from the repo history (7 Dec 2026). Full names only where the commits confirm them.
const CREW: CrewMember[] = [
  { login: 'JasonMomanyi', name: 'Jason Momanyi' },
  { login: 'bigaddict' },
  { login: 'Clinton-Okumu' },
  { login: 'Weaver-K' },
  { login: 'thisishammo', name: 'Hammond Kakhayanga' },
  { login: 'ginakena' },
  { login: 'nicanornicolas', name: 'Nicanor Nicolas' },
  { name: 'Dennis Mutunga' },
  { login: 'nejidevelops' },
  { login: 'Wakarende', name: 'Joy Kirii' },
];

// Portrait sheet cells used for posters (sheet is 5 x 3, numbered left to right, top to bottom)
const PORTRAITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 13, 14];

/** Small stable hash of a string, so each contributor always gets the same portrait and tilt. */
const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

// Each contributor's poster: portrait picked by hash, skipping portraits already taken until all are used
const POSTERS = (() => {
  const taken = new Set<number>();
  return CREW.map((member) => {
    const key = (member.login ?? member.name ?? '').toLowerCase();
    const h = hash(key);
    if (taken.size === PORTRAITS.length) taken.clear();
    let slot = h % PORTRAITS.length;
    while (taken.has(slot)) slot = (slot + 1) % PORTRAITS.length;
    taken.add(slot);
    return {
      key,
      name: member.name ?? member.login ?? '',
      login: member.login,
      href: member.login ? `https://github.com/${member.login}` : 'https://github.com/PiratesOfDevs/ChatterRoom/graphs/contributors',
      portrait: PORTRAITS[slot],
      tilt: ((h >>> 8) % 9) / 2 - 2, // -2deg to 2deg
    };
  });
})();

/** Posters shown per page: 4 on desktop, 3 on laptops, 2 on tablets, 1 on phones. */
const usePostersPerPage = () => {
  const read = () => {
    const w = window.innerWidth;
    return w >= 1280 ? 4 : w >= 1024 ? 3 : w >= 640 ? 2 : 1;
  };
  const [perPage, setPerPage] = useState(read);
  useEffect(() => {
    const onResize = () => setPerPage(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return perPage;
};

/** Crew section: contributors as wanted posters tacked to a tavern notice board, a page at a time. */
export const CrewSection: React.FC = () => {
  const perPage = usePostersPerPage();
  const pages = Math.ceil(POSTERS.length / perPage);
  const [page, setPage] = useState(0);
  const [turned, setTurned] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  useSectionHandover(sectionRef);
  const current = Math.min(page, pages - 1);
  const shown = POSTERS.slice(current * perPage, current * perPage + perPage);

  const turnTo = (next: number) => {
    setTurned(true);
    setPage(next);
  };

  return (
    <section ref={sectionRef} className="absolute inset-0 z-10 overflow-hidden">
      {/* Notice board wall, uncovered over the previous section's background */}
      <NoticeBoardWall />

      <div className="relative flex h-full flex-col justify-center gap-6 px-6 py-8 sm:px-10 md:gap-8 lg:px-14">
        <div className="landing-fade-in flex flex-wrap items-end justify-between gap-4" style={{ animationDelay: '750ms' }}>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Crew</p>
            <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">The crew who built it.</h2>
          </div>
          {pages > 1 && (
            <nav className="flex items-center gap-3" aria-label="Crew pages">
              <BrassControlButton direction="left" onClick={() => turnTo(current - 1)} disabled={current === 0} aria-label="Previous crew page" />
              <p className="font-mono text-xs tracking-wider text-slate-400" aria-live="polite">
                <span className="text-amber-400">{String(current + 1).padStart(2, '0')}</span> / {String(pages).padStart(2, '0')}
              </p>
              <BrassControlButton direction="right" onClick={() => turnTo(current + 1)} disabled={current === pages - 1} aria-label="Next crew page" />
            </nav>
          )}
        </div>

        <ul key={`${perPage}-${current}`} className="flex items-start justify-center gap-8">
          {shown.map((poster, i) => (
            <li
              key={poster.key}
              className={turned ? 'landing-fade-in' : 'crew-poster-settle'}
              style={{ flex: `0 0 calc((100% - ${(perPage - 1) * 2}rem) / ${perPage})`, animationDelay: `${turned ? i * 80 : 900 + i * 130}ms` }}
            >
              {/* Poster width is capped by the screen height so the whole poster stays in view */}
              <div className="mx-auto w-full max-w-[calc((100dvh-15rem)*0.7037)] pt-2">
                <WantedPoster name={poster.name} login={poster.login} href={poster.href} portrait={poster.portrait} tilt={poster.tilt} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
