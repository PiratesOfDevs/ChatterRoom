import React, { useCallback, useRef } from 'react';
import { AnimatedOceanBackground } from '../AnimatedOceanBackground';
import { WoodenButton } from '../WoodenButton';
import { navbarBottom } from './useRevealOnView';

interface MobileHeroSectionProps {
  onSetSail: () => void;
  onExplore: () => void;
}

// Both hero boards share one width so they read as a matching pair, with their lettering centred
const CTA = 'w-[14.5rem] [&>span]:w-full [&>span>span]:justify-center';
// Share of the picture's height scrolled under the navbar by which the ship has sailed off
const SAIL_OFF = 0.5;

/** Phone layout hero: the ship, moon and sea in their own picture, with the welcome, description and both CTAs beneath it. */
export const MobileHeroSection: React.FC<MobileHeroSectionProps> = ({ onSetSail, onExplore }) => {
  const pictureRef = useRef<HTMLDivElement>(null);
  // How far the picture has scrolled up under the navbar, so the ship recedes as the reader heads for About
  const sailedOff = useCallback(() => {
    const picture = pictureRef.current;
    if (!picture) return 0;
    const rect = picture.getBoundingClientRect();
    return (navbarBottom() - rect.top) / (rect.height * SAIL_OFF);
  }, []);

  return (
    <section id="home" className="relative">
      <div ref={pictureRef} className="relative h-[min(88vw,28rem)] w-full">
        <AnimatedOceanBackground section={0} picture scrollProgress={sailedOff} />
      </div>
      <div className="relative mx-auto max-w-2xl px-[max(1.25rem,env(safe-area-inset-left))] pb-16 pt-4">
        <p className="landing-fade-in flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400 min-[360px]:tracking-[0.25em]" style={{ animationDelay: '0ms' }}>
          <span className="h-px w-8 bg-amber-400/70" aria-hidden="true" />
          Encrypted chat · open source
        </p>
        <h1 style={{ animationDelay: '90ms' }} className="landing-fade-in mt-4 text-[clamp(2.5rem,12vw,4.25rem)] font-extrabold leading-[0.95] tracking-tight text-slate-50">
          Welcome to
          <br />
          ChatterRoom
        </h1>
        <p className="landing-fade-in mt-5 max-w-md text-lg leading-relaxed text-slate-300" style={{ animationDelay: '180ms' }}>
          Private chat rooms that vanish when the crew leaves. Every message is locked in your browser before it sets sail.
        </p>
        <div className="landing-fade-in mt-8 flex flex-wrap gap-x-6 gap-y-5" style={{ animationDelay: '270ms' }}>
          <WoodenButton variant="signboard" onClick={onSetSail} className={CTA}>
            {/* Anchor icon */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <circle cx="12" cy="5" r="2.5" />
              <path d="M12 7.5V21M8 11h8M4 14c0 4 3.6 7 8 7s8-3 8-7" />
            </svg>
            Create Room
          </WoodenButton>
          <WoodenButton variant="plank" onClick={onExplore} className={CTA}>
            How it works
          </WoodenButton>
        </div>
      </div>
    </section>
  );
};
