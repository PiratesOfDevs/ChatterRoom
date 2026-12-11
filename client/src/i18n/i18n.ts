import en from './en.json';
import sw from './sw.json';

/**
 * Localization (#25): a JSON dictionary per locale, typed by the English
 * dictionary's keys so a missing Swahili string is a compile error.
 * English is the fallback locale when no preference is stored.
 */

export const SUPPORTED_LOCALES = ['en', 'sw'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

/** Display names for the language selector, in their own language. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  sw: 'Kiswahili',
};

export type TranslationKey = keyof typeof en;
export type TranslationDictionary = Record<TranslationKey, string>;

/** Translation dictionaries keyed by locale. JSON files — see en.json / sw.json. */
export const translations: Record<Locale, TranslationDictionary> = { en, sw };

/** localStorage key holding the user's language choice. */
export const LOCALE_STORAGE_KEY = 'chatterroom:locale';

/** The slice of `Storage` the locale helpers need (injectable for tests). */
export interface LocaleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const browserStorage = (): LocaleStorage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export const isSupportedLocale = (value: string | null | undefined): value is Locale =>
  typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);

/**
 * Load the persisted language choice. Defaults to English when nothing valid
 * is stored or storage is unavailable.
 */
export const loadLocale = (storage: LocaleStorage | null = browserStorage()): Locale => {
  try {
    const stored = storage?.getItem(LOCALE_STORAGE_KEY);
    return isSupportedLocale(stored) ? stored : 'en';
  } catch {
    return 'en';
  }
};

/** Persist the language choice. Best-effort: unavailable storage never throws. */
export const saveLocale = (locale: Locale, storage: LocaleStorage | null = browserStorage()): void => {
  try {
    storage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Preference persistence is best-effort; the in-memory choice still applies.
  }
};

/** Fill `{name}` placeholders in a template; unknown placeholders are left as-is. */
export const formatMessage = (
  template: string,
  params: Record<string, string | number> = {},
): string =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] !== undefined ? String(params[name]) : match,
  );

/**
 * Translate `key` for `locale`, interpolating `{placeholder}` params.
 * Falls back to English for any missing string.
 */
export const translate = (
  locale: Locale,
  key: TranslationKey,
  params: Record<string, string | number> = {},
): string => formatMessage(translations[locale][key] ?? translations.en[key], params);
