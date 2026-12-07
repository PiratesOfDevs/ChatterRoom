import React, {useState} from 'react';
import { useNavigate} from 'react-router-dom';
import { AnimatedOceanBackground } from '../components/landing/AnimatedOceanBackground';
import { HeroSection } from '../components/landing/HeroSection';
import { AboutSection } from '../components/landing/AboutSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { TechStackSection } from '../components/landing/TechStackSection';
import { CrewSection } from '../components/landing/CrewSection';
import { SideRailNav } from '../components/landing/SideRailNav';



/**
 * Generates a cryptographically random hex string to use as a room key.
 * @param length - Number of random bytes (default 32 for 256-bit key)
 * @returns Hex-encoded random string
 */
const generateRandomKey = (length = 32): string => {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

/**
 * Generates a random room ID.
 * @returns A short random room identifier
 */
const generateRoomId = (): string => {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

/**
 * Landing page component.
 * Provides a "Create Room" button that generates a new room with a
 * cryptographic key embedded in the URL hash fragment.
 */
export const Home: React.FC = () => {
  const navigate = useNavigate();

  // Current landing page section (0 = hero, 1 = About, 2 = Features, 3 = Tech stack, 4 = Crew)
  const [section, setSection] = useState(0);


  const handleCreateRoom = () => {
    const roomId = generateRoomId();
    const key = generateRandomKey();
    navigate(`/room/${roomId}#${key}`);
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0B111A] text-slate-100 supports-[height:100dvh]:h-[100dvh]">
      <AnimatedOceanBackground section={section} />
      {section === 0 && (
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-12">
          <span className="text-xl font-extrabold tracking-tight">
            🏴‍☠️ Chatter<span className="text-amber-400">Room</span>
          </span>
          <button
            type="button"
            onClick={handleCreateRoom}
            className="rounded-lg bg-amber-500 px-5 py-2 font-semibold text-[#0B111A] transition hover:bg-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B111A]"
          >
            Try it
          </button>
        </header>
      )}
    {/* Hero  */}
    {section === 0 && <HeroSection onExplore={() => setSection(1)} />}
    {/* Side rails and the sections after the hero, placed between the rails */}
    {section > 0 && <SideRailNav section={section} onNavigate={setSection} onTryIt={handleCreateRoom} />}
    <div className="absolute inset-y-0 left-12 right-12 md:left-20 md:right-20">
      {/* About: what ChatterRoom is */}
      {section === 1 && <AboutSection onTryIt={handleCreateRoom} />}
      {section === 2 && <FeaturesSection />}
      {section === 3 && <TechStackSection />}
      {section === 4 && <CrewSection />}
    </div>
    </div>
  );
};
