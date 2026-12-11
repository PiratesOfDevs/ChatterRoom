import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './i18n/LanguageContext';
import { Home } from './pages/Home';
import { Room } from './pages/Room';

/**
 * Root application component with client-side routing.
 */
export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/room/:roomId" element={<Room />} />
        </Routes>
      </LanguageProvider>
    </BrowserRouter>
  );
};
