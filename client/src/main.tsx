import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { App } from './App';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 4000,
        className:
          'border border-amber-500/30 bg-white/95 text-slate-900 shadow-lg dark:border-amber-500/20 dark:bg-[#131C2B]/95 dark:text-slate-100',
      }}
    />
  </React.StrictMode>,
);
