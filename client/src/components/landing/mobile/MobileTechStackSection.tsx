import React, { useRef, useState } from 'react';
import { ART_H, ART_W, MONO, STACK, ShipArt, ShipPart } from '../TechStackSection';
import { BlueprintBackdrop } from '../BlueprintBackdrop';
import { BackdropHandle } from '../landingMotion';
import { useRevealOnView } from './useRevealOnView';
import { MobilePager } from './MobilePager';

// Each marker appears as the blueprint's left-to-right uncover passes its part of the ship
const MARKER_DELAYS = [560, 520, 820, 940];
// The selected part's notes and the pager follow once the ship is fully drawn
const NOTES_DELAY = 1250;

/**
 * Phone layout Tech stack: the blueprint ship with numbered amber markers on its parts, and the selected part's notes
 * directly beneath it. Tapping a marker or turning the brass pager picks a part and re-inks it in amber.
 */
export const MobileTechStackSection: React.FC = () => {
  const grid = useRef<BackdropHandle>(null);
  const [headingRef, headingShown] = useRevealOnView<HTMLDivElement>(undefined, { view: 0.12, self: 1 });
  const [shipRef, shipShown] = useRevealOnView<SVGSVGElement>(() => grid.current?.reveal());
  const [active, setActive] = useState<ShipPart>(0);
  const pick = (index: number) => index >= 0 && index < STACK.length && setActive(STACK[index].part);
  const current = STACK.findIndex((note) => note.part === active);

  return (
    <section id="tech-stack" className="relative scroll-mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden">
      <BlueprintBackdrop ref={grid} />
      <div className="relative py-16">
        <div ref={headingRef} data-reveal={headingShown ? 'shown' : 'waiting'} className="mx-auto max-w-2xl px-[max(1.25rem,env(safe-area-inset-left))]">
          <div className="landing-fade-in" style={{ animationDelay: '0ms' }}>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Tech stack</p>
            <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight [text-wrap:balance]">How the ship is built.</h2>
          </div>
        </div>

        <div data-reveal={shipShown ? 'shown' : 'waiting'}>
          <svg
            ref={shipRef}
            viewBox={`-40 -50 ${ART_W + 80} ${ART_H + 100}`}
            className="mx-auto mt-6 block w-full max-w-2xl px-1"
            role="group"
            aria-label="Blueprint of the ChatterRoom ship, with numbered parts"
          >
            <ShipArt active={active} onHover={() => undefined} id="bp-mobile" />
            {STACK.map((note, i) => {
              const on = active === note.part;
              return (
                <g
                  key={note.folder}
                  role="button"
                  tabIndex={0}
                  aria-label={`${i + 1}: ${note.folder}, ${note.shipPart}`}
                  aria-pressed={on}
                  onClick={() => pick(i)}
                  onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), pick(i))}
                  className="landing-fade-in cursor-pointer focus:outline-none [&:focus-visible>circle:nth-child(2)]:stroke-amber-200"
                  style={{ animationDelay: `${MARKER_DELAYS[i]}ms` }}
                >
                  {/* Generous invisible tap area around the marker */}
                  <circle cx={note.target[0]} cy={note.target[1]} r="130" fill="transparent" />
                  <circle cx={note.target[0]} cy={note.target[1]} r="62" fill={on ? '#f0b54a' : '#0d1a30'} stroke="#f0b54a" strokeWidth="9" className="transition-colors" />
                  <text x={note.target[0]} y={note.target[1] + 24} textAnchor="middle" fontSize="68" fontWeight="700" fill={on ? '#0d1a30' : '#f0b54a'} fontFamily={MONO}>
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="landing-fade-in mx-auto mt-4 max-w-2xl px-[max(1.25rem,env(safe-area-inset-left))]" style={{ animationDelay: `${NOTES_DELAY}ms` }}>
            {/* Every part's notes share one spot, so the area keeps the height of the longest and nothing below it moves */}
            <div className="grid" aria-live="polite">
              {STACK.map((note, i) => {
                const on = active === note.part;
                return (
                  <div
                    key={note.folder}
                    aria-hidden={!on}
                    className={`col-start-1 row-start-1 flex gap-3 transition-[opacity,visibility] duration-200 ${on ? 'visible opacity-100' : 'invisible opacity-0'}`}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-amber-400 bg-amber-400 font-mono text-sm font-bold text-[#0d1a30]" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-mono text-base font-bold text-amber-400">
                        {note.folder} <span className="font-sans font-semibold text-[#ece3d2]">· {note.name}</span>
                      </h3>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#7f93b3]">{note.shipPart}</p>
                      <p className="mt-1.5 text-sm text-[#c9cfd9]">{note.tools.flat().join(' · ')}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <MobilePager page={current} pages={STACK.length} onTurn={pick} label="ship part" className="mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
};
