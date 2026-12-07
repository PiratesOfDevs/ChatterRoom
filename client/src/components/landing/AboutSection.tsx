import React from 'react';

interface AboutSectionProps {
  onTryIt: () => void;
}

/** About section: what ChatterRoom is, with island props sweeping in from the left and a Try it button. */
export const AboutSection: React.FC<AboutSectionProps> = ({ onTryIt }) => (
  <>
    {/* Palm, bottle and leaves sweep in from the left (desktop only) */}
    <div className="pointer-events-none absolute inset-0 z-10 hidden md:block" aria-hidden="true">
      <img src="/landing/palm.svg" alt="" className="landing-sweep-in absolute bottom-0 left-[2%] w-[26vw] max-w-[380px] [animation-delay:100ms]" />
      <div className="landing-sweep-in absolute bottom-[10%] left-[22%] w-[13vw] max-w-[200px] [animation-delay:250ms]">
        <img src="/landing/bottle.png" alt="" className="landing-bob w-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.5)]" />
      </div>
      <img src="/landing/leaves.svg" alt="" className="landing-sweep-in absolute -bottom-2 -left-4 w-[40vw] max-w-[600px] [animation-duration:1.5s]" />
    </div>

    <section className="absolute inset-0 z-10 flex flex-col justify-end gap-5 bg-gradient-to-t from-[#0B111A] via-[#0B111A]/80 to-transparent px-6 pb-16 sm:px-12 md:left-1/2 md:justify-center md:bg-none md:pb-0 md:pr-16">
      <p className="text-sm font-semibold text-amber-400">What is ChatterRoom?</p>
      <h2 className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">Chat that sinks without a trace.</h2>
      <p className="max-w-xl text-lg text-slate-300">
        ChatterRoom is an end-to-end encrypted, zero-storage chat. Open a room, share the link, talk. Messages are
        encrypted in your browser, and the room is gone once everyone leaves.
      </p>
      <button
        type="button"
        onClick={onTryIt}
        className="w-fit rounded-xl bg-amber-500 px-8 py-3 text-lg font-bold text-[#0B111A] transition hover:-translate-y-0.5 hover:bg-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        Try it now
      </button>
    </section>
  </>
);
