import React from 'react';

const FEATURES = [
  { icon: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z', title: 'End-to-end encrypted', text: 'Messages are sealed with AES-256-GCM in your browser.' },
  { icon: 'M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM11 11v10M11 17h4M11 21h3', title: 'Key stays in the link', text: 'The room key lives after the #, so it never reaches the server.' },
  { icon: 'M4 7h16M4 12h16M4 17h10', title: 'Zero storage', text: 'No database, no logs. The server only relays scrambled bytes.' },
  { icon: 'M12 3v18M3 12h18', title: 'No sign-up', text: 'No accounts or emails. Open a room and share the link.' },
  { icon: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', title: 'Rooms clean up', text: 'Rooms close when everyone leaves, or after 5 idle minutes.' },
  { icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5', title: 'Crews up to 50', text: 'Each room holds up to 50 people by default.' },
];

/** Features section: the six main features as icon cards, with a chest and rock sweeping in from the left. */
export const FeaturesSection: React.FC = () => (
  <>
    {/* Rock and treasure chest sweep in from the left (desktop only) */}
    <div className="pointer-events-none absolute inset-0 z-10 hidden md:block" aria-hidden="true">
      <img src="/landing/rock.svg" alt="" className="landing-sweep-in absolute -bottom-2 -left-4 w-[30vw] max-w-[440px] [animation-duration:1.5s]" />
      <img src="/landing/chest.svg" alt="" className="landing-sweep-in absolute bottom-[8%] left-[8%] w-[16vw] max-w-[240px] [animation-delay:150ms]" />
    </div>

    <section className="absolute inset-0 z-10 flex flex-col justify-end gap-5 bg-gradient-to-t from-[#0B111A] via-[#0B111A]/80 to-transparent px-6 pb-16 sm:px-12 md:left-[38%] md:justify-center md:bg-none md:pb-0 md:pr-16">
      <p className="text-sm font-semibold text-amber-400">Features</p>
      <h2 className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">Private by design, not by promise.</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <div key={feature.title} className="flex flex-col gap-2 rounded-2xl border border-amber-400/20 bg-[#0B111A]/80 p-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-amber-400" aria-hidden="true">
              <path d={feature.icon} />
            </svg>
            <h3 className="font-semibold leading-tight text-slate-100">{feature.title}</h3>
            <p className="hidden text-sm text-slate-400 sm:block">{feature.text}</p>
          </div>
        ))}
      </div>
    </section>
  </>
);
