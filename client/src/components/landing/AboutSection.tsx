import React from 'react';
import { WoodenButton } from './WoodenButton';

interface AboutSectionProps {
  onTryIt: () => void;
}

export const STEPS = [
  { title: 'Create a room', text: 'Your browser makes a fresh secret key. The server never sees it.' },
  { title: 'Share the link', text: 'The key rides after the # in the link, a part browsers never send to the server.' },
  { title: 'Talk, then leave', text: 'Messages are encrypted before they leave your browser. When the crew leaves, the room is gone.' },
];

/** About section: what ChatterRoom is and how it works, beside the floating message bottle drawn by the ocean background. */
export const AboutSection: React.FC<AboutSectionProps> = ({ onTryIt }) => (
  <section className="absolute inset-0 z-10 flex flex-col justify-end bg-gradient-to-t from-[#0B111A] from-50% via-[#0B111A]/80 to-transparent px-6 pb-12 sm:px-12 md:left-[56%] md:justify-center md:bg-none md:pb-0 md:pl-0 md:pr-14 md:pt-24">
    <div className="landing-fade-in" style={{ animationDelay: '150ms' }}>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">What is ChatterRoom?</p>
      <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">Chat that sinks without a trace.</h2>
    </div>
    <p className="landing-fade-in mt-5 max-w-xl text-lg text-slate-300" style={{ animationDelay: '280ms' }}>
      ChatterRoom is an end-to-end encrypted, zero-storage chat. Open a room, share the link, talk. Messages are
      encrypted in your browser, and the room is gone once everyone leaves.
    </p>

    {/* How it works */}
    <ol className="landing-fade-in mt-7 max-w-xl space-y-4" style={{ animationDelay: '410ms' }}>
      {STEPS.map((step, i) => (
        <li key={step.title} className="flex gap-4">
          <span className="font-mono text-sm font-bold text-amber-400">0{i + 1}</span>
          <div>
            <p className="font-semibold text-slate-100">{step.title}</p>
            <p className="text-sm text-slate-400">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>

    <div className="landing-fade-in mt-8" style={{ animationDelay: '540ms' }}>
      <WoodenButton variant="signboard" onClick={onTryIt}>
        Try it now
      </WoodenButton>
    </div>
  </section>
);
