import React from 'react';

interface HeroSectionProps {
  onExplore: () => void;
}

/** Landing hero: welcome heading over the full-screen ship, with an Explore button. */
export const HeroSection: React.FC<HeroSectionProps> = ({ onExplore }) => (
  <section className="absolute inset-0 z-10 flex flex-col justify-end bg-gradient-to-t from-[#0B111A]/90 via-transparent px-6 pb-16 sm:px-12 md:w-1/2 md:justify-center md:bg-none md:pb-0">
    <p className="text-sm font-semibold text-amber-400">Encrypted chat · open source</p>
    <h1 className="mt-3 text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
      Welcome to ChatterRoom
    </h1>
    <button
      type="button"
      onClick={onExplore}
      className="mt-8 w-fit rounded-full border-2 border-slate-100 px-10 py-3 text-lg font-semibold transition hover:bg-slate-100 hover:text-[#0B111A] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      Explore
    </button>
  </section>
);
