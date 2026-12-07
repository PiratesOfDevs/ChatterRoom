import React from 'react';

interface BrassControlButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  direction: 'up' | 'down' | 'left' | 'right' | 'menu' | 'close';
}

// Rivet positions around the bronze ring
const RIVETS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4 + Math.PI / 8;
  return [20 + Math.cos(a) * 16.2, 20 + Math.sin(a) * 16.2];
});

// Arrow path for each direction, plus the menu and close marks
const ARROWS = {
  up: 'M15 22.5 L20 17 L25 22.5',
  down: 'M15 17.5 L20 23 L25 17.5',
  left: 'M22.5 15 L17 20 L22.5 25',
  right: 'M17.5 15 L23 20 L17.5 25',
  menu: 'M15 16 H25 M15 20 H25 M15 24 H25',
  close: 'M16 16 L24 24 M24 16 L16 24',
};

/**
 * A round control drawn as a riveted brass medallion with an arrow, for previous/next section.
 * Hover lifts it and brightens the ring and arrow; pressing pushes it into its shadow.
 */
export const BrassControlButton: React.FC<BrassControlButtonProps> = ({ direction, className = '', disabled, ...rest }) => {
  const live = !disabled;
  return (
    <button
      type="button"
      disabled={disabled}
      {...rest}
      className={`group relative h-9 w-9 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-35 md:h-10 md:w-10 ${className}`}
    >
      {/* Solid shadow the medallion sits on */}
      <span className="absolute inset-0 translate-y-[2px] rounded-full bg-[#06080d]" aria-hidden="true" />
      <svg
        viewBox="0 0 40 40"
        className={`relative h-full w-full transition-transform duration-150 ${live ? '[@media(hover:hover)]:group-hover:-translate-y-px group-active:translate-y-[2px]' : ''}`}
        aria-hidden="true"
      >
        <circle cx="20" cy="20" r="19" fill="#4a361c" stroke="#080d30" strokeWidth="2" />
        <circle cx="20" cy="20" r="14.6" className={`fill-[#7a5a2e] transition-colors ${live ? '[@media(hover:hover)]:group-hover:fill-[#a77a35] [@media(hover:none)]:group-active:fill-[#a77a35]' : ''}`} />
        <path d="M9 15 A12 12 0 0 1 17 8.6" fill="none" stroke="#b08a4e" strokeWidth="1.6" strokeLinecap="round" />
        {RIVETS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" className={`fill-[#24190d] transition-colors ${live ? '[@media(hover:hover)]:group-hover:fill-amber-400 [@media(hover:none)]:group-active:fill-amber-400' : ''}`} />
        ))}
        <circle cx="20" cy="20" r="10.5" fill="#1b150e" stroke="#080d30" strokeWidth="1.5" />
        <path
          d={ARROWS[direction]}
          fill="none"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`stroke-amber-500 transition-colors ${live ? '[@media(hover:hover)]:group-hover:stroke-amber-300 [@media(hover:none)]:group-active:stroke-amber-300' : ''}`}
        />
      </svg>
    </button>
  );
};
