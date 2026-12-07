import React from 'react';
import { BrassControlButton } from '../BrassControlButton';

interface MobilePagerProps {
  page: number;
  pages: number;
  onTurn: (page: number) => void;
  label: string; // what is being paged, e.g. "crew page"
  className?: string;
}

/** Brass previous/next medallions either side of the amber page count, shared by the phone layout's paged sections. */
export const MobilePager: React.FC<MobilePagerProps> = ({ page, pages, onTurn, label, className = '' }) => (
  <nav className={`flex items-center justify-center gap-4 ${className}`} aria-label={`${label[0].toUpperCase()}${label.slice(1)}s`}>
    <BrassControlButton direction="left" onClick={() => onTurn(page - 1)} disabled={page === 0} aria-label={`Previous ${label}`} className="h-11 w-11" />
    <p className="font-mono text-sm tracking-wider text-slate-400" aria-live="polite">
      <span className="text-amber-400">{String(page + 1).padStart(2, '0')}</span> / {String(pages).padStart(2, '0')}
    </p>
    <BrassControlButton direction="right" onClick={() => onTurn(page + 1)} disabled={page === pages - 1} aria-label={`Next ${label}`} className="h-11 w-11" />
  </nav>
);
