import React from 'react';

interface WantedPosterProps {
  name: string;
  login?: string;
  href: string;
  portrait: number; // cell in the portrait sheet, 0-14, read left to right then top to bottom
  tilt: number; // hanging angle in degrees
}

/**
 * One contributor as a wanted poster tacked to the notice board: a cropped portrait from the
 * portrait sheet, the GitHub username on the banner and the display name linked to their profile.
 * Hover lifts the poster off the board on its tack and lengthens its paper shadow.
 */
export const WantedPoster: React.FC<WantedPosterProps> = ({ name, login, href, portrait, tilt }) => (
  <div
    className="group relative mx-auto aspect-[760/1080] w-full origin-top transition-transform duration-300 ease-out [container-type:inline-size] [transform:rotate(var(--tilt))] has-[:focus-visible]:[transform:rotate(var(--lift-tilt))_translateY(-6px)] [@media(hover:hover)]:hover:[transform:rotate(var(--lift-tilt))_translateY(-6px)] [@media(hover:none)]:active:[transform:rotate(var(--tilt))_translateY(2px)]"
    style={{ ['--tilt' as string]: `${tilt}deg`, ['--lift-tilt' as string]: `${tilt * 0.4}deg` } as React.CSSProperties}
  >
    <img
      src="/landing/wanted-poster.webp"
      alt=""
      className="absolute inset-0 h-full w-full select-none [filter:drop-shadow(2px_5px_5px_rgba(0,0,0,0.55))] transition-[filter] duration-300 [@media(hover:hover)]:group-hover:[filter:drop-shadow(6px_16px_12px_rgba(0,0,0,0.5))] group-has-[:focus-visible]:[filter:drop-shadow(6px_16px_12px_rgba(0,0,0,0.5))]"
      draggable={false}
    />

    {/* Portrait cropped from the 5 x 3 portrait sheet into the poster's photo frame */}
    <div
      className="absolute left-[20%] top-[31.6%] h-[42.2%] w-[60%] bg-no-repeat mix-blend-multiply"
      style={{
        backgroundImage: 'url(/landing/crew-portraits.webp)',
        backgroundSize: '500% 300%',
        backgroundPosition: `${(portrait % 5) * 25}% ${Math.floor(portrait / 5) * 50}%`,
      }}
      aria-hidden="true"
    />

    {/* GitHub username on the dark banner */}
    <p className="absolute left-[10%] top-[79.6%] flex h-[4.9%] w-[80%] items-center justify-center truncate font-mono text-[5.2cqw] font-semibold tracking-wide text-[#efe4cc]">
      {login ? `@${login}` : 'Contributor'}
    </p>

    {/* Display name, linked to the GitHub profile; the link covers the whole poster */}
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="absolute left-[8%] top-[85.8%] flex h-[9.5%] w-[84%] items-center justify-center text-center text-[6.4cqw] font-extrabold uppercase leading-none tracking-wide text-[#3d3430] decoration-2 underline-offset-[0.6cqw] after:absolute after:inset-x-[-9.6%] after:bottom-[-50%] after:top-[-904%] after:content-[''] [@media(hover:hover)]:hover:underline focus:outline-none focus-visible:underline [@media(hover:none)]:active:text-amber-700"
    >
      <span className="line-clamp-2">{name}</span>
    </a>

    {/* Brass tack holding the poster to the board */}
    <svg viewBox="0 0 20 20" className="absolute left-1/2 top-[1.6%] w-[6.5%] -translate-x-1/2" aria-hidden="true">
      <circle cx="10.6" cy="11.4" r="7.5" fill="#000" opacity="0.35" />
      <circle cx="10" cy="10" r="7.5" fill="#7a5a2e" stroke="#2a1d10" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="4.6" className="fill-[#a77a35] transition-colors [@media(hover:hover)]:group-hover:fill-amber-400 [@media(hover:none)]:group-active:fill-amber-400" />
      <circle cx="8.2" cy="8" r="1.6" fill="#e9cf96" opacity="0.8" />
    </svg>
  </div>
);
