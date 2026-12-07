import React from 'react';

type WoodenButtonVariant = 'signboard' | 'plank' | 'plaque';

interface WoodenButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: WoodenButtonVariant;
  href?: string; // when set, the board is a link that opens in a new tab
}

interface BoardArt {
  viewBox: string;
  board: string;
  carving: string;
  seam?: string;
  grain: string[];
  scratches: string[];
  highlight: string;
  nails: [number, number][];
  knot: [number, number, number];
  padding: string;
}

// Board shapes per variant, all with the same carved border, grain, scratches, worn edge, nails and knot
const VARIANTS: Record<WoodenButtonVariant, BoardArt> = {
  // Hero primary CTA: a two-plank signboard
  signboard: {
    viewBox: '0 0 260 64',
    board: 'M6 7 L22 3 L90 5 L128 2 L150 4 L155 9 L160 4 L248 3 L256 10 L254 28 L257 44 L252 58 L232 62 L170 60 L126 63 L64 61 L14 63 L4 55 L6 36 L3 20 Z',
    carving: 'M13 12 L128 10 L245 11 L248 32 L246 53 L128 55 L13 54 L11 32 Z',
    seam: 'M5 32 C70 30 140 34 256 31',
    grain: ['M24 17 C70 14 120 20 170 16 S220 13 238 17', 'M30 25 C90 23 150 28 232 24', 'M22 40 C80 38 150 43 236 39', 'M28 48 C100 50 160 45 230 49'],
    scratches: ['M58 19 L70 26', 'M196 42 L206 37 M200 46 L209 41', 'M38 45 L45 42'],
    highlight: 'M10 6 L80 6 M132 4 L146 5 M164 5 L240 5',
    nails: [[19, 19], [241, 19], [19, 46], [241, 46]],
    knot: [212, 45, 6],
    padding: 'px-10 py-4 text-lg',
  },
  // Hero secondary CTA: a single plank, same height as the signboard
  plank: {
    viewBox: '0 0 230 64',
    board: 'M5 9 L16 4 L84 7 L120 5 L216 3 L225 11 L222 26 L226 40 L221 57 L200 61 L120 59 L60 62 L12 60 L4 50 L7 32 L3 18 Z',
    carving: 'M12 13 L118 11 L215 10 L217 32 L215 52 L118 53 L13 54 L11 33 Z',
    grain: ['M22 20 C70 17 130 23 205 18', 'M26 29 C90 27 150 32 208 28', 'M20 40 C80 43 150 37 204 41', 'M30 48 C90 46 150 50 200 47'],
    scratches: ['M150 18 L162 25', 'M46 40 L53 36 M50 44 L57 40'],
    highlight: 'M10 7 L80 8 M124 6 L210 5',
    nails: [[18, 18], [210, 18], [18, 48], [210, 48]],
    knot: [78, 46, 6],
    padding: 'px-9 py-4 text-lg',
  },
  // Header CTA: a compact plaque with chamfered corners
  plaque: {
    viewBox: '0 0 120 44',
    board: 'M8 4 L60 5 L112 3 L117 10 L116 34 L111 41 L60 40 L9 42 L3 35 L4 9 Z',
    carving: 'M12 9 L108 8 L111 13 L110 31 L107 36 L12 37 L9 32 L9 13 Z',
    grain: ['M20 16 C50 14 80 19 102 15', 'M18 29 C50 31 80 26 104 30'],
    scratches: ['M84 19 L91 24'],
    highlight: 'M10 6 L56 6 M66 5 L108 5',
    nails: [[15, 13], [105, 13], [15, 32], [105, 32]],
    knot: [34, 32, 4],
    padding: 'px-6 py-2 text-sm',
  },
};

/**
 * A button drawn as a weathered walnut board (signboard, plank or plaque).
 * Hover lifts the board and turns the lettering, carved border and nails gold; pressing pushes it into its shadow.
 * On touch screens there is no hover: pressing pushes the board in and turns it gold instead.
 */
export const WoodenButton: React.FC<WoodenButtonProps> = ({ variant = 'plank', className = '', children, href, ...rest }) => {
  const v = VARIANTS[variant];
  const line = { fill: 'none', strokeLinecap: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
  const classes = `group relative inline-flex font-bold tracking-wide text-[#f3e7c9] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${className}`;
  const board = (
    <>
      {/* Solid shadow the board sits on */}
      <svg viewBox={v.viewBox} preserveAspectRatio="none" className="absolute inset-0 h-full w-full translate-y-1" aria-hidden="true">
        <path d={v.board} fill="#06080d" />
      </svg>

      {/* The board and its label lift together on hover and press down when clicked */}
      <span className="relative block transition-transform duration-150 [@media(hover:hover)]:group-hover:-translate-y-0.5 group-active:translate-y-[3px]">
        <svg viewBox={v.viewBox} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={v.board} fill="#3a2431" stroke="#1a0f14" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {v.seam && <path d={v.seam} {...line} stroke="#1a0f14" strokeWidth="2" />}
          {v.grain.map((d) => (
            <path key={d} d={d} {...line} stroke="#25151f" strokeWidth="1.2" />
          ))}
          <ellipse cx={v.knot[0]} cy={v.knot[1]} rx={v.knot[2]} ry={v.knot[2] * 0.45} fill="#2b1823" stroke="#1a0f14" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {v.scratches.map((d) => (
            <path key={d} d={d} {...line} stroke="#1a0f14" strokeWidth="1" />
          ))}
          <path d={v.highlight} {...line} stroke="#5a3a48" strokeWidth="1.5" />
          <path d={v.carving} {...line} strokeWidth="1.5" className="stroke-[#1e1218] transition-colors [@media(hover:hover)]:group-hover:stroke-amber-500 [@media(hover:none)]:group-active:stroke-amber-500" />
          {v.nails.map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="2.6" className="fill-[#1b1116] transition-colors [@media(hover:hover)]:group-hover:fill-amber-400 [@media(hover:none)]:group-active:fill-amber-400" />
              <circle cx={cx - 0.8} cy={cy - 0.8} r="0.8" fill="#4a3340" />
            </g>
          ))}
        </svg>
        <span className={`relative flex items-center gap-2 transition-colors [text-shadow:0_1px_0_#1a0f14] [@media(hover:hover)]:group-hover:text-amber-400 [@media(hover:none)]:group-active:text-amber-400 ${v.padding}`}>
          {children}
        </span>
      </span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" aria-label={rest['aria-label']} className={classes}>
      {board}
    </a>
  ) : (
    <button type="button" {...rest} className={classes}>
      {board}
    </button>
  );
};
