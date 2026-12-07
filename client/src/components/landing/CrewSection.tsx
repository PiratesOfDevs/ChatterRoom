import React from 'react';

// Contributors and commit counts from the repo history (7 Dec 2026)
const CREW = [
  { login: 'JasonMomanyi', commits: 17 },
  { login: 'bigaddict', commits: 9 },
  { login: 'Clinton-Okumu', commits: 4 },
  { login: 'Weaver-K', commits: 3 },
  { login: 'thisishammo', commits: 3 },
  { login: 'ginakena', commits: 3 },
  { login: 'nicanornicolas', commits: 2 },
  { login: 'Dennis Mutunga', commits: 2 },
  { login: 'nejidevelops', commits: 1 },
  { login: 'Wakarende', commits: 1 },
];

/** Crew section: everyone who has contributed, linked to their GitHub profile. */
export const CrewSection: React.FC = () => (
  <section className="absolute inset-0 z-10 flex flex-col justify-end gap-5 bg-gradient-to-t from-[#0B111A] via-[#0B111A]/80 to-transparent px-6 pb-16 sm:px-12 md:left-1/2 md:justify-center md:bg-none md:pb-0 md:pr-16">
    <p className="text-sm font-semibold text-amber-400">Contributors</p>
    <h2 className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">The crew who built it.</h2>
    <ul className="grid grid-cols-2 gap-2">
      {CREW.map((member) => (
        <li key={member.login}>
          <a
            href={member.login.includes(' ') ? 'https://github.com/PiratesOfDevs/ChatterRoom/graphs/contributors' : `https://github.com/${member.login}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/20 bg-[#0B111A]/80 px-3 py-2 transition hover:border-amber-400"
          >
            <span className="truncate text-sm font-semibold text-slate-100">{member.login}</span>
            <span className="font-mono text-xs text-slate-400">{member.commits}</span>
          </a>
        </li>
      ))}
    </ul>
  </section>
);
