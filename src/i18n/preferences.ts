import { DEFAULT_LOCALE, isLocale, type Locale } from './locales/index.js';

/** Local storage key for the explicit locale choice (kept stable across releases). */
export const LOCALE_PREFERENCES_KEY = 'wisdom-duel.locale.v1';

const storage = (): Storage | null => {
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  } catch {
    // Accessing localStorage throws in sandboxed iframes and some privacy modes.
    return null;
  }
};

/** A previously stored, still-supported locale choice, or `null`. */
export const storedLocale = (): Locale | null => {
  try {
    const value = storage()?.getItem(LOCALE_PREFERENCES_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
};

/**
 * Maps any BCP 47 tag to a supported locale using locale parsing rather than string
 * slicing: the full canonical tag is tried first (`pt-BR`-style regional catalogs stay
 * possible), then its primary language subtag (`de-CH` → `de`). Unsupported tags yield
 * `null`.
 */
export const matchLocale = (tag: string | null | undefined): Locale | null => {
  if (!tag) return null;
  let locale: Intl.Locale;
  try {
    locale = new Intl.Locale(tag);
  } catch {
    return null;
  }
  if (isLocale(locale.baseName)) return locale.baseName;
  return isLocale(locale.language) ? locale.language : null;
};

/** Locale implied by the browser's language preferences, in priority order. */
export const browserLocale = (): Locale | null => {
  if (typeof navigator === 'undefined') return null;
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of preferred) {
    const match = matchLocale(tag);
    if (match) return match;
  }
  return null;
};

/**
 * Startup resolution order: stored choice → browser language → English.
 * `LOCALES` order is not used, so a stored `fr` wins over a browser `de`.
 */
export const resolveInitialLocale = (): Locale => storedLocale() ?? browserLocale() ?? DEFAULT_LOCALE;

/** Persists the user's choice. Storage failures are ignored: the session still works. */
export const persistLocale = (locale: Locale): void => {
  try {
    storage()?.setItem(LOCALE_PREFERENCES_KEY, locale);
  } catch {
    // Quota or privacy-mode failures must not break language switching.
  }
};

/** Drops the stored choice (used by tests and future settings reset). */
export const clearStoredLocale = (): void => {
  try {
    storage()?.removeItem(LOCALE_PREFERENCES_KEY);
  } catch {
    // Ignored: nothing to clear when storage is unavailable.
  }
};
