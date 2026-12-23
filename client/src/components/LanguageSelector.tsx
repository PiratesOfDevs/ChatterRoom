import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { isSupportedLocale, LANGUAGE_NAMES, SUPPORTED_LOCALES } from '../i18n/i18n';

/**
 * Language selector toggle (#25). The label is bilingual in both locales so
 * the control is recognisable before any language is chosen.
 */
export const LanguageSelector: React.FC = () => {
  const { locale, setLocale } = useLanguage();

  return (
    <select
      aria-label="Language / Lugha"
      value={locale}
      onChange={(event) => {
        if (isSupportedLocale(event.target.value)) {
          setLocale(event.target.value);
        }
      }}
      className="min-h-9 rounded border border-slate-300 bg-slate-100 px-2 py-1.5 text-xs font-medium text-slate-800 transition-colors duration-200 hover:border-amber-500/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 dark:border-slate-700 dark:bg-[#0B111A] dark:text-slate-100 dark:hover:border-amber-400/50 sm:px-3 sm:py-1 sm:text-sm"
    >
      {SUPPORTED_LOCALES.map((supportedLocale) => (
        <option key={supportedLocale} value={supportedLocale}>
          {LANGUAGE_NAMES[supportedLocale]}
        </option>
      ))}
    </select>
  );
};
