import React from 'react';

interface ArtifactPlaqueProps {
  artifact: string; // image of the object mounted on the plaque
  number: number;
  title: string;
  text: string;
}

// Rivets around the brass mount
const RIVETS = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3 + Math.PI / 6;
  return [40 + Math.cos(a) * 34.5, 40 + Math.sin(a) * 34.5];
});

/**
 * A weathered walnut display plaque with an object mounted in a brass ring, a manifest number, a title and a short line.
 * Hover lifts the plaque, turns the carved border, nails and title gold, and tilts the object.
 */
export const ArtifactPlaque: React.FC<ArtifactPlaqueProps> = ({ artifact, number, title, text }) => {
  const line = { fill: 'none', strokeLinecap: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
  const board = 'M8 10 L60 6 L150 9 L230 4 L330 8 L392 6 L396 40 L393 80 L397 118 L388 134 L300 131 L200 136 L110 132 L12 135 L4 104 L7 60 L3 24 Z';
  return (
    <article className="group relative">
      {/* Solid shadow the plaque hangs above */}
      <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="absolute inset-0 h-full w-full translate-y-1.5" aria-hidden="true">
        <path d={board} fill="#06080d" />
      </svg>

      <div className="relative transition-transform duration-200 [@media(hover:hover)]:group-hover:-translate-y-1">
        <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={board} fill="#3a2431" stroke="#1a0f14" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d="M20 30 C120 24 240 34 380 26 M24 62 C140 58 260 66 376 60 M18 96 C120 100 260 92 378 98 M30 120 C150 116 260 124 370 118" {...line} stroke="#25151f" strokeWidth="1.2" />
          <ellipse cx="318" cy="82" rx="10" ry="4" fill="#2b1823" stroke="#1a0f14" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path d="M150 44 L166 52 M262 108 L276 101 M266 112 L280 106 M48 112 L56 108" {...line} stroke="#1a0f14" strokeWidth="1" />
          <path d="M14 9 L120 8 M170 8 L380 6" {...line} stroke="#5a3a48" strokeWidth="1.5" />
          <path d="M18 18 L200 15 L382 17 L384 70 L382 124 L200 126 L18 125 L16 70 Z" {...line} strokeWidth="1.5" className="stroke-[#1e1218] transition-colors [@media(hover:hover)]:group-hover:stroke-amber-500" />
          {[[26, 25], [374, 25], [26, 117], [374, 117]].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="3.4" className="fill-[#1b1116] transition-colors [@media(hover:hover)]:group-hover:fill-amber-400" />
              <circle cx={cx - 1} cy={cy - 1} r="1" fill="#4a3340" />
            </g>
          ))}
        </svg>

        <div className="relative flex items-center gap-4 px-5 py-3 sm:py-5 md:gap-5 md:px-7 md:py-6">
          {/* Brass ring the object is mounted in */}
          <div className="relative h-12 w-12 shrink-0 sm:h-16 sm:w-16 md:h-20 md:w-20">
            <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <circle cx="40" cy="40" r="38.5" fill="#4a361c" stroke="#080d30" strokeWidth="2" />
              <circle cx="40" cy="40" r="32" className="fill-[#7a5a2e] transition-colors [@media(hover:hover)]:group-hover:fill-[#a77a35]" />
              <path d="M14 30 A28 28 0 0 1 30 12" fill="none" stroke="#b08a4e" strokeWidth="2" strokeLinecap="round" />
              {RIVETS.map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" className="fill-[#24190d] transition-colors [@media(hover:hover)]:group-hover:fill-amber-400" />
              ))}
              <circle cx="40" cy="40" r="26" fill="#1b150e" stroke="#080d30" strokeWidth="1.5" />
            </svg>
            <img
              src={artifact}
              alt=""
              className="absolute left-[13%] top-[13%] h-[74%] w-[74%] transition-transform duration-300 [@media(hover:hover)]:group-hover:-rotate-6 [@media(hover:hover)]:group-hover:scale-105"
            />
          </div>

          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-500">No. 0{number}</p>
            <h3 className="mt-0.5 font-bold leading-tight text-[#f3e7c9] transition-colors [text-shadow:0_1px_0_#1a0f14] [@media(hover:hover)]:group-hover:text-amber-400">{title}</h3>
            <p className="mt-1 text-sm leading-snug text-[#d4c3b0]">{text}</p>
          </div>
        </div>
      </div>
    </article>
  );
};
