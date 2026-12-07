import React from 'react';

const NAV_ITEMS = ['Home', 'About', 'Features', 'Tech stack', 'Crew'];

interface SideRailNavProps {
  section: number;
  onNavigate: (section: number) => void;
  onTryIt: () => void;
}

/** Side rails shown after the hero: section links on the left; Try it, previous/next and GitHub on the right. */
export const SideRailNav: React.FC<SideRailNavProps> = ({ section, onNavigate, onTryIt }) => (
  <>
    <aside className="landing-fade-in absolute inset-y-0 left-0 z-20 flex w-12 flex-col items-center justify-between bg-[#0f1724] py-6 md:w-20 md:py-8">
      <button
        type="button"
        onClick={() => onNavigate(0)}
        className="rotate-180 text-lg font-extrabold tracking-tight [writing-mode:vertical-rl] md:text-xl"
      >
        Chatter<span className="text-amber-400">Room</span>
      </button>
      <nav aria-label="Sections" className="flex flex-col-reverse items-center gap-6 md:gap-10">
        {NAV_ITEMS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(i)}
            aria-current={section === i ? 'true' : undefined}
            className={`relative rotate-180 py-1 text-xs font-medium tracking-wide transition [writing-mode:vertical-rl] md:text-sm ${
              section === i ? 'text-slate-100' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {label}
            {/* Active section marker */}
            {section === i && <span className="absolute -right-3 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-amber-400" />}
          </button>
        ))}
      </nav>
    </aside>

    <aside className="landing-fade-in absolute inset-y-0 right-0 z-20 flex w-12 flex-col items-center justify-between bg-[#0f1724] py-6 md:w-20 md:py-8">
      <button
        type="button"
        onClick={onTryIt}
        className="rotate-180 rounded-md border-2 border-slate-100 px-1.5 py-3 text-xs font-semibold tracking-widest transition [writing-mode:vertical-rl] hover:bg-slate-100 hover:text-[#0B111A] md:px-2 md:py-4 md:text-sm"
      >
        Try it
      </button>
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate(section - 1)}
          aria-label="Previous section"
          className="grid h-8 w-8 place-items-center rounded-full border border-amber-400/30 transition hover:border-amber-400 md:h-9 md:w-9"
        >
          ↑
        </button>
        <span className="font-mono text-[10px] text-slate-400 md:text-xs">
          <b className="text-slate-100">0{section + 1}</b> / 0{NAV_ITEMS.length}
        </span>
        <button
          type="button"
          onClick={() => onNavigate(section + 1)}
          disabled={section === NAV_ITEMS.length - 1}
          aria-label="Next section"
          className="grid h-8 w-8 place-items-center rounded-full border border-amber-400/30 transition hover:border-amber-400 disabled:opacity-30 md:h-9 md:w-9"
        >
          ↓
        </button>
      </div>
      <a
        href="https://github.com/PiratesOfDevs/ChatterRoom"
        target="_blank"
        rel="noreferrer"
        className="rotate-180 text-xs font-semibold text-slate-300 [writing-mode:vertical-rl] hover:text-amber-400 md:text-sm"
      >
        GitHub
      </a>
    </aside>
  </>
);
