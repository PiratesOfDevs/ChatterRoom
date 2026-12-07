import React, { useCallback, useRef } from 'react';
import { AnimatedOceanBackground } from '../AnimatedOceanBackground';
import { WoodenButton } from '../WoodenButton';
import { STEPS } from '../AboutSection';
import { useRevealOnView } from './useRevealOnView';

// The bottle starts drifting in once its waterline (this far down the picture) is on screen
const WATERLINE = 0.7;
// Further scroll, as a share of the picture's height, until the bottle is in place
const DRIFT = 0.6;

interface MobileAboutSectionProps {
  onTryIt: () => void;
}

/** Phone layout About: the message bottle floating in its own picture of the night sea, with the full explanation beneath it. */
export const MobileAboutSection: React.FC<MobileAboutSectionProps> = ({ onTryIt }) => {
  const [ref, revealed] = useRevealOnView<HTMLDivElement>(undefined, { view: 0.12, self: 1 });
  const pictureRef = useRef<HTMLDivElement>(null);
  // How far the picture has come up the screen, so the bottle drifts in (and back out) with scroll
  const driftedIn = useCallback(() => {
    const picture = pictureRef.current;
    if (!picture) return 1;
    const rect = picture.getBoundingClientRect();
    return (window.innerHeight - rect.top - rect.height * WATERLINE) / (rect.height * DRIFT);
  }, []);
  return (
    <section id="about" className="relative scroll-mt-[calc(4rem+env(safe-area-inset-top))]">
      <div ref={pictureRef} className="relative h-[min(70vw,24rem)] w-full">
        <AnimatedOceanBackground section={1} picture scrollProgress={driftedIn} />
      </div>
      <div ref={ref} data-reveal={revealed ? 'shown' : 'waiting'} className="relative mx-auto max-w-2xl px-[max(1.25rem,env(safe-area-inset-left))] pb-16 pt-4">
        <div className="landing-fade-in" style={{ animationDelay: '0ms' }}>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">What is ChatterRoom?</p>
          <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight [text-wrap:balance]">Chat that sinks without a trace.</h2>
        </div>
        <p className="landing-fade-in mt-5 text-lg text-slate-300" style={{ animationDelay: '130ms' }}>
          ChatterRoom is an end-to-end encrypted, zero-storage chat. Open a room, share the link, talk. Messages are
          encrypted in your browser, and the room is gone once everyone leaves.
        </p>
        <ol className="mt-7 space-y-5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="landing-fade-in flex gap-4" style={{ animationDelay: `${260 + i * 90}ms` }}>
              <span className="font-mono text-sm font-bold text-amber-400">0{i + 1}</span>
              <div>
                <p className="font-semibold text-slate-100">{step.title}</p>
                <p className="text-sm text-slate-400">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="landing-fade-in mt-9" style={{ animationDelay: '560ms' }}>
          <WoodenButton variant="signboard" onClick={onTryIt}>
            Try it now
          </WoodenButton>
        </div>
      </div>
    </section>
  );
};
