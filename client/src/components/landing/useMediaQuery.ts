import { useEffect, useState } from 'react';

// Screens that get the full-screen landing page; narrower or shorter screens get the phone layout
export const DESKTOP_LANDING = '(min-width: 768px) and (min-height: 500px)';

/** Whether a media query matches right now, kept up to date as the window changes. */
export const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
};
