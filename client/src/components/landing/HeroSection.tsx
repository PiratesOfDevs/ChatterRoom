import React from 'react';
import { WoodenButton } from './WoodenButton';

interface HeroSectionProps {
  onSetSail: () => void;
  onExplore: () => void;
}

/** Landing hero: welcome heading over the full-screen ship, with Create Room and How it works. */
export const HeroSection: React.FC<HeroSectionProps> = ({ onSetSail, onExplore }) => (
  <section className="absolute inset-0 z-10 flex flex-col justify-end bg-gradient-to-t from-[#0B111A] from-40% via-[#0B111A]/50 via-55% to-transparent to-70% px-6 pb-14 sm:px-12 md:w-[52%] md:justify-center md:bg-none md:pb-0 md:pl-16 lg:pl-24">
    <p className="landing-fade-in flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-amber-400" style={{ animationDelay: '0ms' }}>
      <span className="h-px w-8 bg-amber-400/70" aria-hidden="true" />
      Encrypted chat · open source
    </p>
    <h1 style={{ animationDelay: '90ms' }} className="landing-fade-in mt-5 text-5xl font-extrabold leading-[0.92] tracking-tight text-slate-50 sm:text-7xl lg:text-[5.5rem]">
      Welcome to
      <br />
      ChatterRoom
    </h1>
    <p className="landing-fade-in mt-6 max-w-md text-lg leading-relaxed text-slate-300" style={{ animationDelay: '180ms' }}>
      Private chat rooms that vanish when the crew leaves. Every message is locked in your browser before it sets sail.
    </p>
    <div className="landing-fade-in mt-9 flex flex-wrap items-center gap-x-8 gap-y-4" style={{ animationDelay: '270ms' }}>
      <WoodenButton variant="signboard" onClick={onSetSail}>
        {/* Anchor icon */}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <circle cx="12" cy="5" r="2.5" />
          <path d="M12 7.5V21M8 11h8M4 14c0 4 3.6 7 8 7s8-3 8-7" />
        </svg>
        Create Room
      </WoodenButton>
      <WoodenButton variant="plank" onClick={onExplore}>
        How it works
      </WoodenButton>
    </div>
  </section>
);
