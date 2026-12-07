import React, {useState} from 'react';
import { useNavigate} from 'react-router-dom';
import { LandingStage } from '../components/landing/LandingStage';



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
    // Sea, hero, side rails and sections, with every transition between them coordinated by the stage
    <LandingStage section={section} onNavigate={setSection} onCreateRoom={handleCreateRoom} />
  );
};
