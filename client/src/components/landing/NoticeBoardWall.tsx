import React from 'react';

/**
 * Crew section wall: the finished midnight ship timber, uncovered left to right
 * behind a soft-edged mask over whatever was on screen before.
 */
export const NoticeBoardWall: React.FC = () => (
  <div className="absolute inset-0" aria-hidden="true">
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <defs>
        {/* Soft leading edge of the reveal */}
        <linearGradient id="crew-timber-edge" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.86" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="crew-timber-reveal" maskUnits="userSpaceOnUse" x="-2000" y="0" width="4000" height="1000">
          <rect x="0" y="0" width="1860" height="1000" fill="url(#crew-timber-edge)" className="crew-timber-reveal" />
        </mask>
      </defs>
      <image href="/landing/notice-board.svg" width="1600" height="1000" preserveAspectRatio="none" mask="url(#crew-timber-reveal)" />
    </svg>
  </div>
);
