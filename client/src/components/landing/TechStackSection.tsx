import React, { useRef, useState } from 'react';
import { useSectionHandover } from './useSectionHandover';

type ShipPart = 0 | 1 | 2 | 3;

interface StackNote {
  part: ShipPart;
  folder: string;
  shipPart: string;
  name: string;
  tools: string[][]; // tools split over two lines
  side: 'left' | 'right';
  y: number; // baseline of the folder name, in artwork pixels
  marker: [number, number]; // numbered marker beside the text
  target: [number, number]; // point on the ship the connector reaches
}

// Artwork size in pixels; everything below is placed in these units
const ART_W = 1793;
const ART_H = 1401;

// The four parts of the repo, each pinned to the part of the ship it stands for
const STACK: StackNote[] = [
  {
    part: 0,
    folder: 'client/',
    shipPart: 'Sails and upper deck',
    name: 'The app you see',
    tools: [['React 18', 'Vite 5', 'TypeScript 5'], ['Tailwind CSS 3', 'React Router 6']],
    side: 'left',
    y: 420,
    marker: [-12, 408],
    target: [190, 690],
  },
  {
    part: 1,
    folder: 'packages/crypto',
    shipPart: "Captain's quarters at the stern",
    name: 'Shared crypto',
    tools: [['Web Crypto API', 'ECDH P-256'], ['AES-256-GCM']],
    side: 'left',
    y: 1012,
    marker: [-12, 1000],
    target: [150, 1050],
  },
  {
    part: 2,
    folder: 'server/',
    shipPart: 'Mast and signal rigging',
    name: 'The relay',
    tools: [['Node.js 18+', 'Fastify 4'], ['@fastify/websocket', 'ws']],
    side: 'right',
    y: 58,
    marker: [1352, 46],
    target: [852, 46],
  },
  {
    part: 3,
    folder: 'tooling',
    shipPart: 'Keel and structural framework',
    name: 'Build and test',
    tools: [['pnpm workspaces', 'Vitest'], ['Docker Compose']],
    side: 'right',
    y: 1290,
    marker: [1472, 1278],
    target: [1150, 1278],
  },
];

// Ship regions in artwork pixels, used to tint that part amber on hover and as the hover area
const REGIONS: Record<ShipPart, string> = {
  // Sails and the upper deck rail
  0: 'M90 740 L300 380 L560 130 L700 110 L830 170 L1150 180 L1280 180 L1340 330 L1500 560 L1770 830 L1700 860 L1520 1000 L1520 1100 L700 1110 L262 1080 L262 975 L45 955 L45 880 L90 880 Z',
  // Stern castle with the captain's cabin windows
  1: 'M38 950 L268 975 L268 1135 L150 1180 L58 1145 L38 1010 Z',
  // Masts, tops, mastheads and the flag
  2: 'M712 0 H862 V100 H748 V1070 H708 V100 H712 Z M338 230 H374 V960 H338 Z M1203 80 H1242 V1050 H1203 Z',
  // Lower hull below the wales, keel and rudder
  3: 'M140 1170 L700 1205 L1300 1195 L1445 1150 L1420 1260 L1330 1360 L1250 1395 L140 1401 Z',
};

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const ART = '/landing/ship-blueprint.webp';

interface ShipArtProps {
  active: ShipPart | null;
  onHover: (part: ShipPart | null) => void;
  id: string; // keeps mask ids unique when the art is drawn more than once
}

/** The blueprint artwork, uncovered left to right by a mask, with the hovered part re-inked in amber. */
const ShipArt: React.FC<ShipArtProps> = ({ active, onHover, id }) => (
  <g>
    <defs>
      <mask id={`${id}-uncover`} maskUnits="userSpaceOnUse" x="0" y="0" width={ART_W} height={ART_H}>
        <rect width={ART_W} height={ART_H} fill="#fff" className="blueprint-uncover" />
      </mask>
      <filter id={`${id}-amber`}>
        <feFlood floodColor="#f0b54a" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      {([0, 1, 2, 3] as ShipPart[]).map((p) => (
        <clipPath key={p} id={`${id}-region-${p}`}>
          <path d={REGIONS[p]} />
        </clipPath>
      ))}
    </defs>
    <g mask={`url(#${id}-uncover)`}>
      <image href={ART} width={ART_W} height={ART_H} />
      {([0, 1, 2, 3] as ShipPart[]).map((p) => (
        <image
          key={p}
          href={ART}
          width={ART_W}
          height={ART_H}
          filter={`url(#${id}-amber)`}
          clipPath={`url(#${id}-region-${p})`}
          className={`transition-opacity duration-300 ${active === p ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
    </g>
    {/* Hover areas, masts last so they sit above the sails */}
    {([3, 1, 0, 2] as ShipPart[]).map((p) => (
      <path key={p} d={REGIONS[p]} fill="transparent" onMouseEnter={() => onHover(p)} onMouseLeave={() => onHover(null)} />
    ))}
  </g>
);

interface CompactPlanProps {
  viewBox: string;
  className: string;
  active: ShipPart | null;
  onHover: (part: ShipPart | null) => void;
  id: string;
}

/** The artwork without written annotations: numbered markers on the ship that match the list below it. */
const CompactPlan: React.FC<CompactPlanProps> = ({ viewBox, className, active, onHover, id }) => (
  <svg viewBox={viewBox} className={`min-h-0 w-full flex-1 ${className}`} role="img" aria-label="Blueprint of the ChatterRoom ship">
    <ShipArt active={active} onHover={onHover} id={id} />
    {STACK.map((note, i) => (
      <g key={note.folder} className="landing-fade-in" style={{ animationDelay: `${1900 + i * 150}ms` }}>
        <circle cx={note.target[0]} cy={note.target[1]} r="34" fill="#0d1a30" stroke="#f0b54a" strokeWidth="5" />
        <text x={note.target[0]} y={note.target[1] + 13} textAnchor="middle" fontSize="38" fontWeight="700" fill="#f0b54a" fontFamily={MONO}>
          {i + 1}
        </text>
      </g>
    ))}
  </svg>
);

/** Tech stack section: the shipwright's blueprint of the ship, with each part of the repo annotated on the part of the ship it stands for. */
export const TechStackSection: React.FC = () => {
  const [active, setActive] = useState<ShipPart | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  useSectionHandover(sectionRef);

  const hover = (p: ShipPart) => ({ onMouseEnter: () => setActive(p), onMouseLeave: () => setActive(null) });

  return (
    <section ref={sectionRef} className="absolute inset-0 z-10 overflow-hidden">
      {/* Drafting surface with a fine technical grid, sliding in over the sea chart */}
      <div className="landing-sweep-in absolute inset-0 bg-[#0d1a30]" style={{ animationDuration: '0.9s' }} aria-hidden="true">
        <svg className="absolute inset-0 h-full w-full">
          <defs>
            <pattern id="blueprint-grid-fine" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0 H0 V24" fill="none" stroke="#132544" strokeWidth="1" />
            </pattern>
            <pattern id="blueprint-grid" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="url(#blueprint-grid-fine)" />
              <path d="M120 0 H0 V120" fill="none" stroke="#1a3056" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#blueprint-grid)" />
        </svg>
      </div>

      <div className="relative flex h-full flex-col gap-4 px-6 pb-6 pt-8 sm:px-10 lg:px-14">
        <div className="landing-fade-in" style={{ animationDelay: '500ms' }}>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Tech stack</p>
          <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">How the ship is built.</h2>
        </div>

        {/* Wide screens: the artwork with annotations written around it */}
        <svg viewBox="-560 -20 2620 1500" className="hidden min-h-0 w-full flex-1 xl:block" role="img" aria-label="Blueprint of the ChatterRoom ship with the tech stack annotated on its parts">
          <ShipArt active={active} onHover={setActive} id="bp-wide" />
          {STACK.map((note, i) => {
            const on = active === note.part;
            const left = note.side === 'left';
            const tx = left ? note.marker[0] - 34 : note.marker[0] + 34;
            const [mx, my] = note.marker;
            const [px, py] = note.target;
            // Connector grows from the ship part out to its marker
            const connector = `M${px} ${py} L${left ? mx + 22 : mx - 22} ${my}`;
            return (
              <g key={note.folder} {...hover(note.part)} className="cursor-default">
                <path
                  d={connector}
                  pathLength={1}
                  className={`blueprint-draw ${on ? 'stroke-amber-400' : ''}`}
                  style={{ '--draw-delay': `${1700 + i * 150}ms`, '--draw-time': '0.7s' } as React.CSSProperties}
                  stroke="#8aa6cf"
                  strokeWidth="2.5"
                  fill="none"
                />
                <g className="landing-fade-in" style={{ animationDelay: `${1700 + i * 150}ms` }}>
                  <circle cx={px} cy={py} r="8" fill="#f0b54a" />
                </g>
                <g className="landing-fade-in" style={{ animationDelay: `${2150 + i * 150}ms` }}>
                  <circle cx={mx} cy={my} r="22" fill="#0d1a30" stroke="#f0b54a" strokeWidth="3" />
                  <text x={mx} y={my + 9} textAnchor="middle" fontSize="25" fontWeight="700" fill="#f0b54a" fontFamily={MONO}>
                    {i + 1}
                  </text>
                  <g textAnchor={left ? 'end' : 'start'}>
                    <text x={tx} y={note.y} fontSize="44" fontWeight="700" fontFamily={MONO} className={`transition-colors ${on ? 'fill-amber-400' : 'fill-[#f3e7c9]'}`}>
                      {note.folder}
                    </text>
                    <text x={tx} y={note.y + 40} fontSize="22" letterSpacing="3" fill="#7f93b3" fontFamily={MONO}>
                      {note.shipPart.toUpperCase()}
                    </text>
                    <text x={tx} y={note.y + 92} fontSize="36" fontWeight="600" fill="#ece3d2">
                      {note.name}
                    </text>
                    {note.tools.map((line, j) => (
                      <text key={line.join()} x={tx} y={note.y + 140 + j * 42} fontSize="30" fill="#c9cfd9">
                        {line.join('  ·  ')}
                      </text>
                    ))}
                  </g>
                </g>
              </g>
            );
          })}
          <text x={ART_W / 2} y={1468} textAnchor="middle" fontSize="20" letterSpacing="6" fill="#7f93b3" fontFamily={MONO} className="landing-fade-in" style={{ animationDelay: '1200ms' }}>
            THE CHATTERROOM · SHEER AND SAIL PLAN · SHEET 04 OF 05
          </text>
        </svg>

        {/* Narrower screens: the artwork on its own, numbered, with the annotations listed below it */}
        <CompactPlan viewBox={`-20 -20 ${ART_W + 40} ${ART_H + 40}`} className="xl:hidden" active={active} onHover={setActive} id="bp-compact" />
        <ol className="grid shrink-0 grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 xl:hidden">
          {STACK.map((note, i) => (
            <li key={note.folder} {...hover(note.part)} className="landing-fade-in flex gap-3" style={{ animationDelay: `${2000 + i * 150}ms` }}>
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-amber-400 font-mono text-xs font-bold text-amber-400">{i + 1}</span>
              <div className="min-w-0">
                <p className={`font-mono text-sm font-bold transition-colors ${active === note.part ? 'text-amber-400' : 'text-[#f3e7c9]'}`}>
                  {note.folder} <span className="font-sans font-semibold text-[#ece3d2]">· {note.name}</span>
                </p>
                <p className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-[#7f93b3] sm:block">{note.shipPart}</p>
                <p className="text-xs text-[#c9cfd9]">{note.tools.flat().join(' · ')}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
