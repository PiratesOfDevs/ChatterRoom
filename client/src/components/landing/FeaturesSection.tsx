import React from 'react';
import { ArtifactPlaque } from './ArtifactPlaque';

const FEATURES = [
  { artifact: '/landing/artifacts/strongbox.svg', title: 'End-to-end encrypted', text: 'Messages are sealed with AES-256-GCM in your browser.' },
  { artifact: '/landing/artifacts/key.svg', title: 'Key stays in the link', text: 'The room key lives after the #, so it never reaches the server.' },
  { artifact: '/landing/artifacts/logbook.svg', title: 'Zero storage', text: 'No database, no logs. The server only relays scrambled bytes.' },
  { artifact: '/landing/artifacts/compass.svg', title: 'No sign-up', text: 'No accounts or emails. Open a room and share the link.' },
  { artifact: '/landing/artifacts/hourglass.svg', title: 'Rooms clean up', text: 'Rooms close when everyone leaves, or after 5 idle minutes.' },
  { artifact: '/landing/artifacts/wheel.svg', title: 'Crews up to 50', text: 'Each room holds up to 50 people by default.' },
];

// Slight hanging angle per plaque so the display doesn't read as a rigid grid
const TILTS = [-0.8, 0.5, -0.4, 0.6, -0.6, 0.4];

/** Features section: the six main features as mounted artifacts on plaques, laid over a captain's sea chart. */
export const FeaturesSection: React.FC = () => (
  <section className="absolute inset-0 z-10 overflow-hidden">
    {/* Sea chart slides in from the left and covers the ocean */}
    <div className="landing-sweep-in absolute inset-0" style={{ animationDuration: '1.1s' }} aria-hidden="true">
      <img src="/landing/sea-chart.svg" alt="" className="absolute inset-0 h-full w-full object-cover object-left-bottom" />
      {/* Chart border: double rule with alternating scale marks */}
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        <rect x="1.2" y="1.8" width="97.6" height="96.4" fill="none" stroke="#2b3d5c" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <rect x="2.2" y="3.2" width="95.6" height="93.6" fill="none" stroke="#2b3d5c" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <rect x="1.7" y="2.5" width="96.6" height="95" fill="none" stroke="#2b3d5c" strokeWidth="7" strokeDasharray="36 36" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>

    <div className="relative flex h-full flex-col justify-center gap-6 px-6 py-10 sm:px-10 md:gap-8 lg:px-14">
      <div className="landing-fade-in" style={{ animationDelay: '700ms' }}>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Features</p>
        <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">Private by design, not by promise.</h2>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-6 xl:grid-cols-3 xl:gap-x-6 xl:gap-y-7">
        {FEATURES.map((feature, i) => (
          <div key={feature.title} className={`landing-sweep-in ${i % 3 === 1 ? 'xl:mt-8' : ''}`} style={{ animationDelay: `${300 + i * 90}ms` }}>
            <div style={{ transform: `rotate(${TILTS[i]}deg)` }}>
              <ArtifactPlaque artifact={feature.artifact} number={i + 1} title={feature.title} text={feature.text} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);
