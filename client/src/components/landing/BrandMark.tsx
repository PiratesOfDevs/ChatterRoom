import React from 'react';

/** The ChatterRoom flag mark, shared by every landing logo so desktop and phones show the same brand. */
export const BrandFlag: React.FC<{ className?: string }> = ({ className }) => (
  <span className={className} aria-hidden="true">
    🏴‍☠️
  </span>
);

/** The ChatterRoom wordmark with "Room" in amber. */
export const BrandWordmark: React.FC = () => (
  <>
    Chatter<span className="text-amber-400">Room</span>
  </>
);
