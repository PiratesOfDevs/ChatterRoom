import React, { useCallback, useEffect, useState } from 'react';
import { MobileNavbar } from './MobileNavbar';
import { MobileHeroSection } from './MobileHeroSection';
import { MobileAboutSection } from './MobileAboutSection';
import { MobileFeaturesSection } from './MobileFeaturesSection';
import { MobileTechStackSection } from './MobileTechStackSection';
import { MobileCrewSection } from './MobileCrewSection';
import { MobileFooter } from './MobileFooter';
import { prefersReducedMotion } from '../landingMotion';

// Section anchors, in page order (matching the nav)
const SECTION_IDS = ['home', 'about', 'features', 'tech-stack', 'crew'];

interface MobileLandingProps {
  onCreateRoom: () => void;
}

/**
 * Phone layout of the landing page: one naturally scrolling page with a sticky navbar, each section on its own
 * background, entrances that play as sections scroll into view, and a footer.
 */
export const MobileLanding: React.FC<MobileLandingProps> = ({ onCreateRoom }) => {
  const [active, setActive] = useState(0);

  // The current section is the last one whose top has passed a line a third of the way down the screen
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.33;
      let current = 0;
      SECTION_IDS.forEach((id, i) => {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= line) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Behind the page (overscroll on phones) shows the night sky rather than white
  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = '#0B111A';
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);

  const scrollToSection = useCallback((index: number) => {
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (index === 0) window.scrollTo({ top: 0, behavior });
    else document.getElementById(SECTION_IDS[index])?.scrollIntoView({ behavior, block: 'start' });
  }, []);

  return (
    <div className="landing-mobile min-h-[100dvh] overflow-x-clip bg-[#0B111A] text-slate-100 [-webkit-tap-highlight-color:transparent]">
      <MobileNavbar active={active} onNavigate={scrollToSection} onTryIt={onCreateRoom} />
      <main>
        <MobileHeroSection onSetSail={onCreateRoom} onExplore={() => scrollToSection(1)} />
        <MobileAboutSection onTryIt={onCreateRoom} />
        <MobileFeaturesSection />
        <MobileTechStackSection />
        <MobileCrewSection />
      </main>
      <MobileFooter onBackToTop={() => scrollToSection(0)} />
    </div>
  );
};
