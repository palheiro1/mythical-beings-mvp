import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, LOCALES } from './locales/index.js';
import { en } from './locales/en.js';

/**
 * Shared i18next instance used by the app, the language switcher and the test setup.
 *
 * - English is bundled statically; every other locale is added at runtime by
 *   `changeLocale` (`src/i18n/changeLocale.ts`).
 * - `returnNull: false` keeps `t()` returning strings, matching the type augmentation
 *   in `src/i18n/types.d.ts`.
 * - `escapeValue: false` because React already escapes rendered text.
 */
export const i18n = i18next.createInstance();

export const i18nReady = i18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: LOCALES.map((locale) => locale.code),
  defaultNS: 'translation',
  ns: ['translation'],
  keySeparator: '.',
  interpolation: { escapeValue: false },
  returnNull: false,
  // All resources are local, so there is nothing to fetch during init. Resolving
  // synchronously means components and tests never render before English is usable.
  initAsync: false,
});
