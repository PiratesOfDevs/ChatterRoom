import React from 'react';

const STACK = [
  { folder: 'client/', name: 'The app you see', tools: ['React 18', 'Vite 5', 'TypeScript 5', 'Tailwind CSS 3', 'React Router 6'] },
  { folder: 'packages/crypto', name: 'Shared crypto', tools: ['Web Crypto API', 'ECDH P-256', 'AES-256-GCM'] },
  { folder: 'server/', name: 'The relay', tools: ['Node.js 18+', 'Fastify 4', '@fastify/websocket', 'ws'] },
  { folder: 'tooling', name: 'Build and test', tools: ['pnpm workspaces', 'Vitest', 'Docker Compose'] },
];

/** Tech stack section: each part of the monorepo with the tools it uses. The ship sails up close behind it. */
export const TechStackSection: React.FC = () => (
  <section className="absolute inset-0 z-10 flex flex-col justify-end gap-5 bg-gradient-to-t from-[#0B111A] via-[#0B111A]/80 to-transparent px-6 pb-16 sm:px-12 md:right-1/2 md:justify-center md:bg-none md:pb-0 md:pl-16">
    <p className="text-sm font-semibold text-amber-400">Tech stack</p>
    <h2 className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">How the ship is built.</h2>
    <ul className="flex flex-col gap-3">
      {STACK.map((part) => (
        <li key={part.folder} className="rounded-2xl border border-amber-400/20 bg-[#0B111A]/80 p-4">
          <div className="flex items-center gap-3">
            <code className="rounded border border-amber-400/30 px-2 text-xs text-amber-400">{part.folder}</code>
            <span className="font-semibold text-slate-100">{part.name}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {part.tools.map((tool) => (
              <span key={tool} className="rounded-full border border-slate-600 px-3 py-0.5 text-xs text-slate-300">
                {tool}
              </span>
            ))}
          </div>
        </li>
      ))}
    </ul>
  </section>
);
