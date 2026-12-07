import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatedOceanBackground } from './AnimatedOceanBackground';
import { HeroSection } from './HeroSection';
import { AboutSection } from './AboutSection';
import { FeaturesSection } from './FeaturesSection';
import { TechStackSection } from './TechStackSection';
import { CrewSection } from './CrewSection';
import { SideRailNav } from './SideRailNav';
import { WoodenButton } from './WoodenButton';
import { NauticalChartBackdrop } from './NauticalChartBackdrop';
import { BlueprintBackdrop } from './BlueprintBackdrop';
import { NoticeBoardWall } from './NoticeBoardWall';
import { BrandFlag, BrandWordmark } from './BrandMark';
import { BackdropHandle, CONTENT_EXIT_MS, prefersReducedMotion, reverseEntrance, wait } from './landingMotion';

// Which background each section stands on: 0 = the open sea (Home and About), then the chart, the blueprint and the timber wall.
// Higher backgrounds are stacked above lower ones, so moving forward reveals one on top and moving back peels it away.
const BACKDROP_LEVEL = [0, 0, 2, 3, 4];

// How long the sea alone carries a Home <-> About change before the next content arrives (ship sailing off or back, bottle drifting)
const SEA_ONLY_MS = { toAbout: 250, toHome: 700 };
// About also has to let its bottle drift away before another background covers the sea
const BOTTLE_EXIT_MS = 650;

interface LandingStageProps {
  section: number;
  onNavigate: (section: number) => void;
  onCreateRoom: () => void;
}

/**
 * Plays every landing page transition on one timeline:
 * 1. the outgoing section's content leaves (its own entrance played backwards) while its background stays;
 * 2. the background turns into the destination's (its own reveal, or the same motion reversed);
 * 3. the destination's content arrives.
 * The sea, moon and waves keep running underneath; the side rails slide only when Home is involved.
 * Navigating again mid-transition heads straight for the newest section once the current step is done.
 */
export const LandingStage: React.FC<LandingStageProps> = ({ section, onNavigate, onCreateRoom }) => {
  const [content, setContent] = useState<number | null>(section);
  const [seaStop, setSeaStop] = useState(section);
  const [railsShown, setRailsShown] = useState(section !== 0);
  const contentRef = useRef<HTMLDivElement>(null);
  const chart = useRef<BackdropHandle>(null);
  const blueprint = useRef<BackdropHandle>(null);
  const timber = useRef<BackdropHandle>(null);
  const target = useRef(section);
  const settledAt = useRef(section);
  const running = useRef(false);
  target.current = section;

  const backdrop = (level: number) => (level === 2 ? chart.current : level === 3 ? blueprint.current : level === 4 ? timber.current : null);

  // Opening on a section after Home (e.g. after widening from the phone layout) shows its background at once
  useLayoutEffect(() => {
    backdrop(BACKDROP_LEVEL[settledAt.current])?.set(true);
  }, []);

  const run = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    while (target.current !== settledAt.current) {
      const from = settledAt.current;
      let to = target.current;
      const reduce = prefersReducedMotion();
      const fromLevel = BACKDROP_LEVEL[from];

      // Phase 1: outgoing content leaves. On the open sea, the ship, bottle and rails start moving with it.
      if (fromLevel === 0) setSeaStop(to);
      if ((from === 0) !== (to === 0)) setRailsShown(to !== 0);
      if (contentRef.current) {
        const bottleLeaving = from === 1 && BACKDROP_LEVEL[to] > 0;
        await reverseEntrance(contentRef.current, reduce ? 0 : bottleLeaving ? BOTTLE_EXIT_MS : CONTENT_EXIT_MS);
      }
      setContent(null);

      // Clicked again while the content was leaving: head straight for the newest section instead
      to = target.current;
      const toLevel = BACKDROP_LEVEL[to];
      if (fromLevel === 0) setSeaStop(to);
      setRailsShown(to !== 0);
      if (to === from) {
        setContent(to);
        continue;
      }

      // Phase 2: the background turns into the destination's
      if (toLevel > fromLevel) {
        await backdrop(toLevel)?.reveal();
        [2, 3, 4].forEach((level) => level !== toLevel && backdrop(level)?.set(false));
        setSeaStop(to);
      } else if (toLevel < fromLevel) {
        // The destination's background waits underneath (instantly, while still covered), then the current one peels away
        [2, 3, 4].forEach((level) => level !== fromLevel && backdrop(level)?.set(level === toLevel));
        setSeaStop(to);
        await backdrop(fromLevel)?.conceal();
      } else if (!reduce) {
        await wait(to === 0 ? SEA_ONLY_MS.toHome : SEA_ONLY_MS.toAbout);
      }
      settledAt.current = to;

      // Phase 3: incoming content arrives, unless the visitor has already moved on
      if (target.current === to) setContent(to);
    }
    running.current = false;
  }, []);

  useEffect(() => {
    run();
  }, [section, run]);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0B111A] text-slate-100 supports-[height:100dvh]:h-[100dvh]">
      <AnimatedOceanBackground section={seaStop} />

      {/* Home: header and hero over the full-screen sea */}
      {content === 0 && (
        <div ref={contentRef} key="home" className="absolute inset-0 z-10">
          <header className="landing-fade-in absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-12" style={{ animationDelay: '0ms' }}>
            <span className="text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">
              <BrandFlag /> <BrandWordmark />
            </span>
            <WoodenButton variant="plaque" onClick={onCreateRoom}>
              Try it
            </WoodenButton>
          </header>
          {/* Hero  */}
          <HeroSection onSetSail={onCreateRoom} onExplore={() => onNavigate(1)} />
        </div>
      )}

      {/* Side rails and the sections after the hero, placed between the rails */}
      <SideRailNav shown={railsShown} section={section} onNavigate={onNavigate} onTryIt={onCreateRoom} />
      <div className="absolute inset-y-0 left-12 right-12 md:left-20 md:right-20">
        <NauticalChartBackdrop ref={chart} />
        <BlueprintBackdrop ref={blueprint} />
        <NoticeBoardWall ref={timber} />
        {content !== null && content > 0 && (
          <div ref={contentRef} key={content} className="absolute inset-0">
            {/* About: what ChatterRoom is */}
            {content === 1 && <AboutSection onTryIt={onCreateRoom} />}
            {content === 2 && <FeaturesSection />}
            {content === 3 && <TechStackSection />}
            {content === 4 && <CrewSection />}
          </div>
        )}
      </div>
    </div>
  );
};
