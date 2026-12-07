import React from 'react';
import { ArtifactPlaque } from './ArtifactPlaque';

export const FEATURES = [
  { artifact: '/landing/artifacts/strongbox.svg', title: 'End-to-end encrypted', text: 'Messages are sealed with AES-256-GCM in your browser.' },
  { artifact: '/landing/artifacts/key.svg', title: 'Key stays in the link', text: 'The room key lives after the #, so it never reaches the server.' },
  { artifact: '/landing/artifacts/logbook.svg', title: 'Zero storage', text: 'No database, no logs. The server only relays scrambled bytes.' },
  { artifact: '/landing/artifacts/compass.svg', title: 'No sign-up', text: 'No accounts or emails. Open a room and share the link.' },
  { artifact: '/landing/artifacts/hourglass.svg', title: 'Rooms clean up', text: 'Rooms close when everyone leaves, or after 5 idle minutes.' },
  { artifact: '/landing/artifacts/wheel.svg', title: 'Crews up to 50', text: 'Each room holds up to 50 people by default.' },
];

// Slight hanging angle per plaque so the display doesn't read as a rigid grid
export const TILTS = [-0.8, 0.5, -0.4, 0.6, -0.6, 0.4];

/** Features section: the six main features as mounted artifacts on plaques, laid over the captain's sea chart (drawn by NauticalChartBackdrop). */
export const FeaturesSection: React.FC = () => (
  <section className="absolute inset-0 z-10 overflow-hidden">
    <div className="relative flex h-full flex-col justify-center gap-6 px-6 py-10 sm:px-10 md:gap-8 lg:px-14">
      <div className="landing-fade-in" style={{ animationDelay: '0ms' }}>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">Features</p>
        <h2 className="mt-3 text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">Private by design, not by promise.</h2>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-6 xl:grid-cols-3 xl:gap-x-6 xl:gap-y-7">
        {FEATURES.map((feature, i) => (
          <div key={feature.title} className={`landing-plaque-in ${i % 3 === 1 ? 'xl:mt-8' : ''}`} style={{ animationDelay: `${120 + i * 80}ms` }}>
            <div style={{ transform: `rotate(${TILTS[i]}deg)` }}>
              <ArtifactPlaque artifact={feature.artifact} number={i + 1} title={feature.title} text={feature.text} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);
