import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  loadLocale,
  saveLocale,
  translate,
  type Locale,
  type TranslationKey,
} from './i18n';

export interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Translate a key in the active locale, with `{placeholder}` interpolation. */
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

// Default (used when a component renders outside the provider, e.g. in unit
// tests): English with a no-op setter, so existing bare renders keep working.
const defaultValue: LanguageContextValue = {
  locale: 'en',
  setLocale: () => {},
  t: (key, params) => translate('en', key, params),
};

const LanguageContext = createContext<LanguageContextValue>(defaultValue);

export interface LanguageProviderProps {
  children: React.ReactNode;
  /** Starting locale; defaults to the persisted choice (or English). */
  initialLocale?: Locale;
}

/**
 * Holds the UI language for the whole app (#25). The choice is persisted to
 * `localStorage` on every change via `setLocale`.
 */
export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children, initialLocale }) => {
  const [locale, setLocaleState] = useState<Locale>(() => initialLocale ?? loadLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    saveLocale(next);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
    }),
    [locale, setLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

/** Read the active locale and translator. Safe to call outside the provider (English defaults). */
export const useLanguage = (): LanguageContextValue => useContext(LanguageContext);
