import React from 'react';
import { WoodenButton } from '../WoodenButton';
import { BrassControlButton } from '../BrassControlButton';
import { GitHubMark } from '../SideRailNav';
import { BrandFlag, BrandWordmark } from '../BrandMark';

interface MobileFooterProps {
  onBackToTop: () => void;
}

/** Phone layout footer: the logo, a line on the open-source project, GitHub and a brass Back to top. */
export const MobileFooter: React.FC<MobileFooterProps> = ({ onBackToTop }) => (
  <footer className="border-t border-slate-800 bg-[#0f1724] px-[max(1.25rem,env(safe-area-inset-left))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-10">
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-6">
      <p className="text-2xl font-extrabold tracking-tight text-slate-50">
        <BrandFlag /> <BrandWordmark />
      </p>
      <p className="text-sm leading-relaxed text-slate-400">Open source, end-to-end encrypted and built by the PiratesOfDevs crew.</p>
      <div className="flex w-full flex-wrap items-center justify-between gap-5">
        <WoodenButton variant="plaque" href="https://github.com/PiratesOfDevs/ChatterRoom" aria-label="ChatterRoom on GitHub" className="before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']">
          <GitHubMark className="h-4 w-4" />
          GitHub
        </WoodenButton>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400" aria-hidden="true">
            Back to top
          </span>
          <BrassControlButton direction="up" onClick={onBackToTop} aria-label="Back to top" className="h-11 w-11" />
        </div>
      </div>
    </div>
  </footer>
);
